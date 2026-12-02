const ACTIVE = new Set(["assigned", "in_review"]);

export function isReviewReminderDue(input: {
  status: string;
  assignedAt: string | null;
  lastRemindedAt: string | null;
  hasReview: boolean;
  now: Date;
  quietDays: number;
}) {
  if (input.hasReview) return false;
  if (!ACTIVE.has(input.status)) return false;
  if (!input.assignedAt) return false;
  const quietMs = input.quietDays * 24 * 60 * 60 * 1000;
  const assignedAt = Date.parse(input.assignedAt);
  if (!Number.isFinite(assignedAt)) return false;
  if (input.now.getTime() - assignedAt < quietMs) return false;
  if (!input.lastRemindedAt) return true;
  const remindedAt = Date.parse(input.lastRemindedAt);
  if (!Number.isFinite(remindedAt)) return true;
  return input.now.getTime() - remindedAt >= quietMs;
}
