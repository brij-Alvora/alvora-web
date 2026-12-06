export const NOTIFICATION_TYPES = [
  "review_received",
  "validation_completed",
  "reputation_level_up",
  "project_published",
  "support_ticket_updated",
  "support_ticket_resolved",
  "account_warned",
  "project_score_updated",
  "reputation_increased",
  "validation_opportunity",
  "validation_request_accepted",
  "validation_request_declined",
  "review_acknowledged",
  "validation_request_received",
  "reviewer_assigned",
  "review_started",
  "review_invited",
  "review_reminder",
  "review_published",
  "review_appreciated",
  "validation_needs_assignment",
  "mentor_granted",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  review_received: "Review received",
  validation_completed: "Validation completed",
  reputation_level_up: "Reputation level up",
  project_published: "Project published",
  support_ticket_updated: "Support ticket updated",
  support_ticket_resolved: "Support ticket resolved",
  account_warned: "Account warning",
  project_score_updated: "Project score updated",
  reputation_increased: "Reputation increased",
  validation_opportunity: "New validation opportunity",
  validation_request_accepted: "Validation request accepted",
  validation_request_declined: "Validation request declined",
  review_acknowledged: "Review acknowledged",
  validation_request_received: "Validation request received",
  reviewer_assigned: "Assigned to review",
  review_started: "Review started",
  review_invited: "Review invitation",
  review_reminder: "Review reminder",
  review_published: "Review published",
  review_appreciated: "Review appreciated",
  validation_needs_assignment: "Needs assignment",
  mentor_granted: "Mentor recognition",
};

export function isNotificationType(value: string): value is NotificationType {
  return (NOTIFICATION_TYPES as readonly string[]).includes(value);
}

export function isNotificationUnread(item: {
  is_read?: boolean;
  read_at?: string | null;
}) {
  if (typeof item.is_read === "boolean") return !item.is_read;
  return !item.read_at;
}
