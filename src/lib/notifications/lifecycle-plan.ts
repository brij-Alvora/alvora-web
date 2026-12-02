import type { NotificationCategory } from "@/lib/notifications/categories";
import { LIFECYCLE_COPY } from "@/lib/notifications/events";
import type { NotificationType } from "@/lib/notifications/types";
import type { NotificationEntityType, ValidationStatus } from "@/lib/supabase/types";

export type LifecycleNotice = {
  userIds: string[];
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  href: string;
  entityType: NotificationEntityType;
  entityId: string;
  ctaLabel?: string;
};

function unique(ids: Array<string | null | undefined>) {
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

function notice(
  copy: (typeof LIFECYCLE_COPY)[keyof typeof LIFECYCLE_COPY],
  input: {
    userIds: Array<string | null | undefined>;
    href: string;
    entityType: NotificationEntityType;
    entityId: string;
    message?: string;
  },
): LifecycleNotice {
  return {
    userIds: unique(input.userIds),
    type: copy.type,
    category: copy.category,
    title: copy.subject,
    message: input.message ?? copy.message,
    href: input.href,
    entityType: input.entityType,
    entityId: input.entityId,
    ctaLabel: copy.ctaLabel,
  };
}

export function noticesForValidationRequested(input: {
  requestId: string;
  requestedBy: string;
  ownerId: string | null;
  reviewerIds: string[];
  adminIds: string[];
}): LifecycleNotice[] {
  const requestPath = `/validations/${input.requestId}`;
  return [
    notice(LIFECYCLE_COPY.requestReceived, {
      userIds: [input.requestedBy, input.ownerId],
      href: requestPath,
      entityType: "validation_request",
      entityId: input.requestId,
    }),
    notice(LIFECYCLE_COPY.opportunity, {
      userIds: input.reviewerIds,
      href: `${requestPath}/review`,
      entityType: "validation_request",
      entityId: input.requestId,
    }),
    notice(LIFECYCLE_COPY.needsAssignment, {
      userIds: input.adminIds,
      href: `/admin/validations/${input.requestId}`,
      entityType: "validation_request",
      entityId: input.requestId,
    }),
  ];
}

export function noticesForReviewerAssigned(input: {
  requestId: string;
  requestTitle: string;
  requestedBy: string;
  ownerId: string | null;
  reviewerId: string;
}): LifecycleNotice[] {
  return [
    notice(LIFECYCLE_COPY.reviewerAssigned, {
      userIds: [input.requestedBy, input.ownerId],
      href: `/validations/${input.requestId}`,
      entityType: "validation_request",
      entityId: `${input.requestId}:assigned:${input.reviewerId}`,
    }),
    notice(LIFECYCLE_COPY.invited, {
      userIds: [input.reviewerId],
      href: `/validations/${input.requestId}`,
      entityType: "validation_request",
      entityId: `${input.requestId}:invited:${input.reviewerId}`,
      message: `${input.requestTitle} is waiting for your review.`,
    }),
  ];
}

export function noticesForReviewStarted(input: {
  requestId: string;
  requestedBy: string;
  ownerId: string | null;
}): LifecycleNotice[] {
  return [
    notice(LIFECYCLE_COPY.reviewStarted, {
      userIds: [input.requestedBy, input.ownerId],
      href: `/validations/${input.requestId}`,
      entityType: "validation_request",
      entityId: `${input.requestId}:started`,
    }),
  ];
}

export function noticesForReviewSubmitted(input: {
  requestId: string;
  projectId: string;
  requestedBy: string;
  ownerId: string | null;
  reviewerId: string;
  reviewId: string;
}): LifecycleNotice[] {
  const builders = unique([input.requestedBy, input.ownerId]).filter(
    (id) => id !== input.reviewerId,
  );
  return [
    notice(LIFECYCLE_COPY.reviewReady, {
      userIds: builders,
      href: `/projects/${input.projectId}/feedback`,
      entityType: "review",
      entityId: input.reviewId,
    }),
    notice(LIFECYCLE_COPY.published, {
      userIds: [input.reviewerId],
      href: `/validations/${input.requestId}`,
      entityType: "review",
      entityId: input.reviewId,
    }),
  ];
}

export function noticeForReviewReminder(input: {
  requestId: string;
  reviewerId: string;
}): LifecycleNotice {
  return notice(LIFECYCLE_COPY.reminder, {
    userIds: [input.reviewerId],
    href: `/validations/${input.requestId}`,
    entityType: "validation_request",
    entityId: `${input.requestId}:reminder`,
  });
}

export function statusForAssignment(
  status: ValidationStatus,
): "assigned" | null {
  if (status === "open" || status === "assigned") return "assigned";
  return null;
}

export function statusForReviewStart(
  status: ValidationStatus,
): "in_review" | null {
  if (status === "open" || status === "assigned") return "in_review";
  return null;
}

export function canAssignedReviewerStart(input: {
  status: ValidationStatus;
  assignedReviewerId: string | null;
  reviewerId: string;
}) {
  if (!statusForReviewStart(input.status)) return false;
  if (
    input.assignedReviewerId &&
    input.assignedReviewerId !== input.reviewerId
  ) {
    return false;
  }
  return true;
}

export function statusForReviewSubmit(
  status: ValidationStatus,
): "reviewed" | null {
  if (status === "open" || status === "assigned" || status === "in_review") {
    return "reviewed";
  }
  return null;
}
