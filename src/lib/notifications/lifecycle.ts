import { revalidatePath } from "next/cache";

import {
  getAdminRecipientIds,
  getReviewAudienceIds,
  rememberReviewerIntent,
} from "@/lib/notifications/audience";
import { notifyUsers } from "@/lib/notifications/dispatch";
import { LIFECYCLE_COPY } from "@/lib/notifications/events";
import {
  noticesForReviewerAssigned,
  noticesForReviewStarted,
  noticesForReviewSubmitted,
  noticesForValidationRequested,
  canAssignedReviewerStart,
  statusForAssignment,
  statusForReviewSubmit,
} from "@/lib/notifications/lifecycle-plan";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ValidationRequest } from "@/lib/supabase/types";
import { advanceValidationRequest } from "@/lib/validation/transitions";
import { mapValidationRequest } from "@/lib/validation/map-request";
import { isIndependentReviewer } from "@/lib/security/review-rules";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sendNotices(
  notices: Array<{
    userIds: string[];
    type: Parameters<typeof notifyUsers>[1]["type"];
    title: string;
    message: string;
    href: string;
    entityType: Parameters<typeof notifyUsers>[1]["entityType"];
    entityId: string;
    category: Parameters<typeof notifyUsers>[1]["category"];
    ctaLabel?: string;
  }>,
) {
  await Promise.all(
    notices
      .filter((notice) => notice.userIds.length > 0)
      .map((notice) =>
        notifyUsers(notice.userIds, {
          type: notice.type,
          title: notice.title,
          message: notice.message,
          href: notice.href,
          entityType: notice.entityType,
          entityId: notice.entityId,
          category: notice.category,
          ctaLabel: notice.ctaLabel,
          deliverEmail: true,
        }),
      ),
  );
}

export async function notifyValidationRequested(input: {
  request: ValidationRequest;
  ownerId: string | null;
}) {
  const reviewers = await getReviewAudienceIds([
    input.request.requested_by,
    input.ownerId ?? "",
  ]);
  const admins = await getAdminRecipientIds();
  await sendNotices(
    noticesForValidationRequested({
      requestId: input.request.id,
      requestedBy: input.request.requested_by,
      ownerId: input.ownerId,
      reviewerIds: reviewers,
      adminIds: admins,
    }),
  );
}

export async function assignValidationReviewer(input: {
  requestId: string;
  reviewerId: string;
}) {
  if (!UUID_RE.test(input.requestId) || !UUID_RE.test(input.reviewerId)) {
    return { error: "Choose a reviewer" };
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("validation_requests")
    .select("*")
    .eq("id", input.requestId)
    .maybeSingle();
  const request = mapValidationRequest(
    (existing ?? null) as Record<string, unknown> | null,
  );
  if (!request) return { error: "Request not found" };
  if (!statusForAssignment(request.status)) {
    return { error: "This request is already in review." };
  }
  if (request.assigned_reviewer_id === input.reviewerId) {
    return { success: "Reviewer already assigned" };
  }

  const { data: project } = await admin
    .from("projects")
    .select("owner_id, status")
    .eq("id", request.project_id)
    .maybeSingle();
  const ownerId =
    typeof project?.owner_id === "string" ? project.owner_id : null;
  const projectStatus =
    typeof project?.status === "string" ? project.status : null;
  if (
    !isIndependentReviewer({
      reviewerId: input.reviewerId,
      ownerId,
      requestedBy: request.requested_by,
    }) ||
    projectStatus !== "published"
  ) {
    return { error: "That person cannot review this request" };
  }

  const now = new Date().toISOString();
  const saved = await advanceValidationRequest({
    requestId: request.id,
    from: ["open", "assigned"],
    patch: {
      status: "assigned",
      assigned_reviewer_id: input.reviewerId,
      assigned_at: now,
      last_reminded_at: null,
    },
  });
  if (!saved) return { error: "Could not assign a reviewer" };

  await sendNotices(
    noticesForReviewerAssigned({
      requestId: request.id,
      requestTitle: request.request_title,
      requestedBy: request.requested_by,
      ownerId,
      reviewerId: input.reviewerId,
    }),
  );

  revalidatePath("/validations");
  revalidatePath(`/validations/${request.id}`);
  revalidatePath("/admin/validations");
  revalidatePath(`/admin/validations/${request.id}`);
  return { success: "Reviewer assigned" };
}

export async function recordReviewStarted(requestId: string, reviewerId: string) {
  if (!UUID_RE.test(requestId) || !reviewerId) return;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("validation_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();
    const request = mapValidationRequest(
      (data ?? null) as Record<string, unknown> | null,
    );
    if (!request) return;
    if (
      !canAssignedReviewerStart({
        status: request.status,
        assignedReviewerId: request.assigned_reviewer_id,
        reviewerId,
      })
    ) {
      return;
    }
    if (request.requested_by === reviewerId) return;

    const { data: project } = await admin
      .from("projects")
      .select("owner_id")
      .eq("id", request.project_id)
      .maybeSingle();
    const ownerId =
      typeof project?.owner_id === "string" ? project.owner_id : null;
    if (ownerId === reviewerId) return;

    const now = new Date().toISOString();
    const saved = await advanceValidationRequest({
      requestId,
      from: ["open", "assigned"],
      patch: {
        status: "in_review",
        review_started_at: request.review_started_at ?? now,
        assigned_reviewer_id: request.assigned_reviewer_id ?? reviewerId,
        assigned_at: request.assigned_at ?? now,
      },
    });
    if (!saved) return;

    await sendNotices(
      noticesForReviewStarted({
        requestId: request.id,
        requestedBy: request.requested_by,
        ownerId,
      }),
    );
    revalidatePath("/validations");
    revalidatePath(`/validations/${request.id}`);
    revalidatePath("/admin/validations");
  } catch (error) {
    console.error(
      "[notifications] review start was not recorded",
      error instanceof Error ? error.message : error,
    );
  }
}

export async function onReviewSubmitted(input: {
  request: ValidationRequest;
  ownerId: string | null;
  reviewerId: string;
  reviewId: string;
}) {
  const now = new Date().toISOString();
  if (statusForReviewSubmit(input.request.status)) {
    await advanceValidationRequest({
      requestId: input.request.id,
      from: ["open", "assigned", "in_review"],
      patch: {
        status: "reviewed",
        reviewed_at: now,
        review_started_at: input.request.review_started_at ?? now,
        assigned_reviewer_id:
          input.request.assigned_reviewer_id ?? input.reviewerId,
        assigned_at: input.request.assigned_at ?? now,
      },
    });
  }

  await rememberReviewerIntent(input.reviewerId);

  await sendNotices(
    noticesForReviewSubmitted({
      requestId: input.request.id,
      projectId: input.request.project_id,
      requestedBy: input.request.requested_by,
      ownerId: input.ownerId,
      reviewerId: input.reviewerId,
      reviewId: input.reviewId,
    }).filter((item) => item.type === "review_published"),
  );
}

/**
 * Future event. Call this when a builder marks a review helpful.
 * No review-scoring or helpful control ships with this lifecycle.
 */
export async function notifyReviewAppreciated(input: {
  reviewerId: string;
  requestId: string;
  reviewId: string;
}) {
  const appreciated = LIFECYCLE_COPY.appreciated;
  await notifyUsers([input.reviewerId], {
    type: appreciated.type,
    title: appreciated.subject,
    message: appreciated.message,
    href: `/validations/${input.requestId}`,
    entityType: "review",
    entityId: `${input.reviewId}:appreciated`,
    category: appreciated.category,
    ctaLabel: appreciated.ctaLabel,
    deliverEmail: true,
  });
}
