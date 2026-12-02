import { getActiveValidatorIds } from "@/lib/notifications/dispatch";
import { createAdminClient } from "@/lib/supabase/admin";

const AUDIENCE_CAP = 80;

type ProfileRef = {
  id: string;
  user_id: string | null;
  username?: string | null;
  full_name?: string | null;
  is_founding_mentor?: boolean | null;
  reviewer_intent?: boolean | null;
  role?: string | null;
};

function authId(row: ProfileRef) {
  return row.user_id || row.id;
}

function unique(ids: Array<string | null | undefined>) {
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

export async function getFoundingMentorIds() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id, user_id")
    .eq("is_founding_mentor", true)
    .limit(200);
  if (error || !data) return [];
  return unique((data as ProfileRef[]).map(authId));
}

export async function getReviewerIntentIds() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id, user_id, reviewer_intent")
    .eq("reviewer_intent", true)
    .limit(200);
  if (error || !data) return [];
  return unique((data as ProfileRef[]).map(authId));
}

export async function getReviewAudienceIds(excludeUserIds: string[]) {
  const excluded = new Set(excludeUserIds.filter(Boolean));
  const [mentors, intent, historical] = await Promise.all([
    getFoundingMentorIds(),
    getReviewerIntentIds(),
    getActiveValidatorIds(excludeUserIds[0] ?? ""),
  ]);
  const rest = unique([...intent, ...historical]).filter(
    (id) => !mentors.includes(id),
  );
  return unique([...mentors, ...rest])
    .filter((id) => !excluded.has(id))
    .slice(0, AUDIENCE_CAP);
}

export async function getAdminRecipientIds() {
  const admin = createAdminClient();
  const ids = new Set<string>();
  const { data } = await admin
    .from("profiles")
    .select("id, user_id, role")
    .eq("role", "admin")
    .limit(100);
  for (const row of (data ?? []) as ProfileRef[]) {
    const id = authId(row);
    if (id) ids.add(id);
  }

  const wanted = new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
  if (wanted.size === 0) return [...ids];

  try {
    for (let page = 1; page <= 5; page += 1) {
      const { data: listed, error } = await admin.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      if (error) break;
      for (const user of listed.users) {
        const email = user.email?.trim().toLowerCase();
        if (email && wanted.has(email)) ids.add(user.id);
      }
      if (listed.users.length < 200) break;
    }
  } catch {
    return [...ids];
  }
  return [...ids];
}

export type AssignableReviewer = {
  userId: string;
  label: string;
  kind: "mentor" | "reviewer";
};

function reviewerLabel(row: ProfileRef) {
  const name = row.full_name?.trim();
  if (name) return name;
  if (row.username) return `@${row.username}`;
  return authId(row);
}

export async function getAssignableReviewers(): Promise<AssignableReviewer[]> {
  const admin = createAdminClient();
  const withIntent = await admin
    .from("profiles")
    .select(
      "id, user_id, username, full_name, is_founding_mentor, reviewer_intent",
    )
    .or("is_founding_mentor.eq.true,reviewer_intent.eq.true")
    .limit(100);

  let rows = (withIntent.data ?? []) as unknown as ProfileRef[];
  if (withIntent.error) {
    const mentorsOnly = await admin
      .from("profiles")
      .select("id, user_id, username, full_name, is_founding_mentor")
      .eq("is_founding_mentor", true)
      .limit(100);
    rows = (mentorsOnly.data ?? []) as unknown as ProfileRef[];
  }

  const seen = new Set<string>();
  const reviewers: AssignableReviewer[] = [];
  for (const row of rows) {
    const userId = authId(row);
    if (!userId || seen.has(userId)) continue;
    seen.add(userId);
    reviewers.push({
      userId,
      label: reviewerLabel(row),
      kind: row.is_founding_mentor ? "mentor" : "reviewer",
    });
  }
  reviewers.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "mentor" ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
  return reviewers;
}

export async function rememberReviewerIntent(userId: string) {
  if (!userId) return;
  try {
    const admin = createAdminClient();
    await admin
      .from("profiles")
      .update({ reviewer_intent: true })
      .or(`id.eq.${userId},user_id.eq.${userId}`)
      .eq("reviewer_intent", false);
  } catch (error) {
    console.error(
      "[notifications] reviewer intent was not saved",
      error instanceof Error ? error.message : error,
    );
  }
}
