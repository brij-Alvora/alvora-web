import type { NotificationType } from "@/lib/notifications/types";

export const NOTIFICATION_CATEGORIES = [
  "builder",
  "reviewer",
  "mentor",
  "system",
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> =
  {
    builder: "Builder",
    reviewer: "Reviewer",
    mentor: "Mentor",
    system: "System",
  };

export function isNotificationCategory(
  value: string,
): value is NotificationCategory {
  return (NOTIFICATION_CATEGORIES as readonly string[]).includes(value);
}

export function categoryForNotificationType(
  type: NotificationType,
): NotificationCategory {
  switch (type) {
    case "review_received":
    case "validation_completed":
    case "project_published":
    case "project_score_updated":
    case "validation_request_accepted":
    case "validation_request_declined":
    case "validation_request_received":
    case "reviewer_assigned":
    case "review_started":
      return "builder";
    case "validation_opportunity":
    case "review_acknowledged":
    case "review_invited":
    case "review_reminder":
    case "review_published":
      return "reviewer";
    case "review_appreciated":
    case "mentor_granted":
      return "mentor";
    default:
      return "system";
  }
}
