import { hasProfileValue } from "@/lib/profile/presentation";
import { mapReview } from "@/lib/review/map-review";
import { getAdminClientOrNull } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Review } from "@/lib/supabase/types";
import { asMentorStatus } from "@/lib/reputation/eligibility";
import {
  buildTrustAnchor,
  snapshotReviewSource,
  type TrustAnchor,
  type TrustAnchorReviewInput,
} from "@/lib/trust-anchor/build";

type ProfileSource = {
  id: string;
  userId: string | null;
  foundingMentor: boolean;
  mentorStatus: ReturnType<typeof asMentorStatus>;
  name: string | null;
  username: string | null;
};

export async function loadProjectTrustAnchor(
  projectId: string,
): Promise<TrustAnchor | null> {
  const admin = getAdminClientOrNull();
  const supabase = admin ?? (await createClient());

  const { data: projectRow } = await supabase
    .from("projects")
    .select("id, status")
    .eq("id", projectId)
    .maybeSingle();
  if (!projectRow || projectRow.status !== "published") return null;

  const [{ data: reviewRows }, { data: requestRows }] = await Promise.all([
    supabase
      .from("reviews")
      .select("*")
      .eq("project_id", projectId)
      .eq("moderation_status", "visible"),
    supabase
      .from("validation_requests")
      .select("id, request_title, assigned_reviewer_id")
      .eq("project_id", projectId),
  ]);

  const reviews = (Array.isArray(reviewRows) ? reviewRows : [])
    .map((row) => mapReview(row as Record<string, unknown>))
    .filter((row): row is Review => row !== null);
  if (reviews.length === 0) return null;

  const reviewerIds = [...new Set(reviews.map((review) => review.reviewer_id))];
  const [{ data: byUserId }, { data: byId }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, user_id, username, full_name, is_founding_mentor, mentor_status")
      .in("user_id", reviewerIds),
    supabase
      .from("profiles")
      .select("id, user_id, username, full_name, is_founding_mentor, mentor_status")
      .in("id", reviewerIds),
  ]);

  const profiles = new Map<string, ProfileSource>();
  for (const row of [...(byUserId ?? []), ...(byId ?? [])]) {
    const profile = mapProfileSource(row as Record<string, unknown>);
    if (!profile) continue;
    profiles.set(profile.id, profile);
    if (profile.userId) profiles.set(profile.userId, profile);
  }

  const requests = new Map<string, { title: string }>();
  if (Array.isArray(requestRows)) {
    for (const row of requestRows) {
      if (typeof row.id !== "string") continue;
      requests.set(row.id, {
        title: typeof row.request_title === "string" ? row.request_title : "",
      });
    }
  }

  const requestTitles: Record<string, string> = {};
  for (const [id, request] of requests) {
    if (request.title) requestTitles[id] = request.title;
  }

  const input: TrustAnchorReviewInput[] = reviews.map((review) => {
    const profile = profiles.get(review.reviewer_id) ?? null;
    const source =
      review.review_source ??
      snapshotReviewSource({
        isFoundingMentor: profile?.foundingMentor === true,
        mentorStatus: profile?.mentorStatus,
      });
    return {
      id: review.id,
      source,
      authorLabel: reviewAuthorLabel(source, profile?.foundingMentor === true),
      rating: review.rating,
      whatWorksWell: review.what_works_well,
      improvementAreas: review.improvement_areas,
      recommendations: review.recommendations,
      validationRequestId: review.validation_request_id,
      createdAt: review.created_at,
      reviewerName: profile?.name ?? null,
      reviewerUsername: profile?.username ?? null,
    };
  });

  return buildTrustAnchor({ reviews: input, requestTitles });
}

function reviewAuthorLabel(
  source: TrustAnchorReviewInput["source"],
  foundingMentor: boolean,
) {
  if (source === "mentor" && foundingMentor) return "Founding Mentor Council";
  if (source === "mentor") return "Mentor";
  return "Builder";
}

function mapProfileSource(row: Record<string, unknown>): ProfileSource | null {
  const id = typeof row.id === "string" ? row.id : "";
  if (!id) return null;
  const fullName = typeof row.full_name === "string" ? row.full_name.trim() : "";
  const username = typeof row.username === "string" ? row.username.trim() : "";
  return {
    id,
    userId: typeof row.user_id === "string" ? row.user_id : null,
    foundingMentor: row.is_founding_mentor === true,
    mentorStatus: asMentorStatus(row.mentor_status),
    name: hasProfileValue(fullName) ? fullName : null,
    username: username || null,
  };
}
