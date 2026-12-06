import type { NotificationCategory } from "@/lib/notifications/categories";
import type { NotificationType } from "@/lib/notifications/types";

export const REVIEW_REMINDER_DAYS_DEFAULT = 3;

export type LifecycleEventCopy = {
  type: NotificationType;
  category: NotificationCategory;
  subject: string;
  message: string;
  ctaLabel?: string;
};

export const LIFECYCLE_COPY = {
  requestReceived: {
    type: "validation_request_received",
    category: "builder",
    subject: "Validation request received",
    message:
      "Your validation request has been received.\n\nFor this founding cohort, Alvora matches each request with a Builder or a Mentor.",
    ctaLabel: "View Request",
  },
  reviewerAssigned: {
    type: "reviewer_assigned",
    category: "builder",
    subject: "Someone has been assigned to review your project",
    message: "Someone has been assigned to review your project.",
    ctaLabel: "View Request",
  },
  reviewStarted: {
    type: "review_started",
    category: "builder",
    subject: "Your project is now under review",
    message: "Someone has started reviewing your project.",
    ctaLabel: "View Request",
  },
  reviewReady: {
    type: "review_received",
    category: "builder",
    subject: "Your review is ready",
    message: "Your review is ready. The project’s Trust Anchor now includes this review.",
    ctaLabel: "View Review",
  },
  opportunity: {
    type: "validation_opportunity",
    category: "reviewer",
    subject: "New project available for review",
    message: "New project available for review.",
    ctaLabel: "Review Project",
  },
  invited: {
    type: "review_invited",
    category: "reviewer",
    subject: "You've been invited to review a project",
    message: "You've been invited to review a project.",
    ctaLabel: "Open Request",
  },
  reminder: {
    type: "review_reminder",
    category: "reviewer",
    subject: "Review reminder",
    message: "A review is still waiting for your feedback.",
    ctaLabel: "Open Request",
  },
  published: {
    type: "review_published",
    category: "reviewer",
    subject: "Your review is now public",
    message: "Your review is now public.",
    ctaLabel: "View Review",
  },
  appreciated: {
    type: "review_appreciated",
    category: "mentor",
    subject: "A builder marked your review helpful",
    message: "A builder marked your review helpful.",
    ctaLabel: "View review",
  },
  needsAssignment: {
    type: "validation_needs_assignment",
    category: "system",
    subject: "New validation request",
    message: "New validation request.",
    ctaLabel: "Open Validation Request",
  },
} as const satisfies Record<string, LifecycleEventCopy>;

const CTA_BY_TYPE: Partial<Record<NotificationType, string>> = {
  validation_request_received: LIFECYCLE_COPY.requestReceived.ctaLabel,
  reviewer_assigned: LIFECYCLE_COPY.reviewerAssigned.ctaLabel,
  review_started: LIFECYCLE_COPY.reviewStarted.ctaLabel,
  review_received: LIFECYCLE_COPY.reviewReady.ctaLabel,
  validation_opportunity: LIFECYCLE_COPY.opportunity.ctaLabel,
  review_invited: LIFECYCLE_COPY.invited.ctaLabel,
  review_reminder: LIFECYCLE_COPY.reminder.ctaLabel,
  review_published: LIFECYCLE_COPY.published.ctaLabel,
  review_appreciated: LIFECYCLE_COPY.appreciated.ctaLabel,
  validation_needs_assignment: LIFECYCLE_COPY.needsAssignment.ctaLabel,
};

export function ctaLabelForNotificationType(type: NotificationType) {
  return CTA_BY_TYPE[type];
}

export function reviewReminderDays(
  value = process.env.REVIEW_REMINDER_DAYS,
) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return REVIEW_REMINDER_DAYS_DEFAULT;
  return Math.floor(parsed);
}
