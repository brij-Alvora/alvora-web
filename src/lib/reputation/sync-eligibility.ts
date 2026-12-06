import { calculateReputation } from "@/lib/reputation/calculator";
import {
  asMentorStatus,
  evaluateMentorEligibility,
} from "@/lib/reputation/eligibility";
import { getAdminClientOrNull } from "@/lib/supabase/admin";
import type { AccountStatus } from "@/lib/supabase/types";

export async function syncMentorEligibility(userId: string): Promise<void> {
  try {
    const admin = getAdminClientOrNull();
    if (!admin || !userId) return;

    const { data: profileRow, error } = await admin
      .from("profiles")
      .select("id, mentor_status, mentor_eligible_at, account_status")
      .or(`user_id.eq.${userId},id.eq.${userId}`)
      .limit(1)
      .maybeSingle();
    if (error || !profileRow) return;

    const accountStatus = accountStanding(profileRow.account_status);
    const current = asMentorStatus(profileRow.mentor_status);
    if (current === "mentor" || current === "mentor_eligible") return;

    const ownerIds = [userId, profileRow.id].filter(
      (id): id is string => typeof id === "string" && id.length > 0,
    );
    const [reputation, participation, publishedProjects] = await Promise.all([
      calculateReputation(userId),
      countVisibleReviewsOnOthers(userId),
      countPublishedProjects(ownerIds),
    ]);
    const next = evaluateMentorEligibility({
      mentorStatus: current,
      mentorEligibleAt:
        typeof profileRow.mentor_eligible_at === "string"
          ? profileRow.mentor_eligible_at
          : null,
      points: reputation.total_points,
      visibleReviewsOnOthers: participation,
      publishedProjects,
      accountStatus,
      now: new Date().toISOString(),
    });
    if (!next.changed) return;

    await admin
      .from("profiles")
      .update({
        mentor_status: next.mentorStatus,
        mentor_eligible_at: next.mentorEligibleAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profileRow.id);
  } catch (error) {
    console.error(
      "[reputation] mentor eligibility sync failed",
      error instanceof Error ? error.message : error,
    );
  }
}

async function countVisibleReviewsOnOthers(userId: string): Promise<number> {
  const admin = getAdminClientOrNull();
  if (!admin) return 0;
  const { data: reviews } = await admin
    .from("reviews")
    .select("project_id")
    .eq("reviewer_id", userId)
    .eq("moderation_status", "visible");
  const projectIds = [
    ...new Set(
      (reviews ?? [])
        .map((review) => review.project_id)
        .filter((id): id is string => typeof id === "string"),
    ),
  ];
  if (projectIds.length === 0) return 0;
  const { data: projects } = await admin
    .from("projects")
    .select("id, owner_id")
    .in("id", projectIds);
  const owned = new Set(
    (projects ?? [])
      .filter((project) => project.owner_id === userId)
      .map((project) => project.id),
  );
  return (reviews ?? []).filter(
    (review) => typeof review.project_id === "string" && !owned.has(review.project_id),
  ).length;
}

async function countPublishedProjects(ownerIds: string[]): Promise<number> {
  const admin = getAdminClientOrNull();
  const ids = [...new Set(ownerIds)];
  if (!admin || ids.length === 0) return 0;
  const { count } = await admin
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("status", "published")
    .in("owner_id", ids);
  return count ?? 0;
}

function accountStanding(value: unknown): AccountStatus {
  return value === "warned" || value === "suspended" || value === "banned"
    ? value
    : "active";
}
