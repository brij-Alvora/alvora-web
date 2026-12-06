import { describe, expect, it } from "vitest";

import { initialEmailStatus } from "@/lib/notifications/email";
import {
  canAssignedReviewerStart,
  noticeForReviewReminder,
  noticesForReviewerAssigned,
  noticesForReviewStarted,
  noticesForReviewSubmitted,
  noticesForValidationRequested,
  statusForAssignment,
  statusForReviewStart,
  statusForReviewSubmit,
} from "@/lib/notifications/lifecycle-plan";
import { mapNotification } from "@/lib/notifications/map-notification";
import { notificationHref } from "@/lib/notifications/href";
import { unreadCount } from "@/lib/notifications/queries";
import { isNotificationUnread } from "@/lib/notifications/types";
import type { AppNotification } from "@/lib/supabase/types";

const requestId = "8f30947c-79d1-45b0-a1a4-135da746c692";

describe("validation request created", () => {
  const notices = noticesForValidationRequested({
    requestId,
    requestedBy: "builder",
    ownerId: "owner",
    reviewerIds: ["mentor", "reviewer", "builder"],
    adminIds: ["admin"],
  });

  it("notifies the builder, reviewers, and admin", () => {
    const builder = notices.find((item) => item.type === "validation_request_received");
    const reviewers = notices.find((item) => item.type === "validation_opportunity");
    const admin = notices.find((item) => item.type === "validation_needs_assignment");
    expect(builder?.userIds).toEqual(["builder", "owner"]);
    expect(builder?.title).toBe("Validation request received");
    expect(builder?.message).toContain(
      "For this founding cohort, Alvora matches each request with a Builder or a Mentor.",
    );
    expect(builder?.ctaLabel).toBe("View Request");
    expect(builder?.href).toBe(`/validations/${requestId}`);
    expect(reviewers?.title).toBe("New project available for review");
    expect(reviewers?.message).toBe("New project available for review.");
    expect(reviewers?.ctaLabel).toBe("Review Project");
    expect(reviewers?.href).toBe(`/validations/${requestId}/review`);
    expect(reviewers?.userIds).toEqual(["mentor", "reviewer", "builder"]);
    expect(admin?.title).toBe("New validation request");
    expect(admin?.ctaLabel).toBe("Open Validation Request");
    expect(admin?.href).toBe(`/admin/validations/${requestId}`);
    expect(admin?.category).toBe("system");
  });
});

describe("reviewer assignment", () => {
  it("notifies the builder and the assigned reviewer, including a reassignment", () => {
    const first = noticesForReviewerAssigned({
      requestId,
      requestTitle: "Agent kit",
      requestedBy: "builder",
      ownerId: null,
      reviewerId: "mentor-a",
    });
    const second = noticesForReviewerAssigned({
      requestId,
      requestTitle: "Agent kit",
      requestedBy: "builder",
      ownerId: null,
      reviewerId: "mentor-b",
    });
    expect(statusForAssignment("open")).toBe("assigned");
    expect(statusForAssignment("assigned")).toBe("assigned");
    expect(statusForAssignment("in_review")).toBeNull();
    expect(statusForAssignment("completed")).toBeNull();
    expect(first[0]?.title).toBe(
      "Someone has been assigned to review your project",
    );
    expect(first[0]?.message).toBe(
      "Someone has been assigned to review your project.",
    );
    expect(first[1]?.title).toBe("You've been invited to review a project");
    expect(first[1]?.ctaLabel).toBe("Open Request");
    expect(first[1]?.userIds).toEqual(["mentor-a"]);
    expect(second[0]?.entityId).not.toBe(first[0]?.entityId);
    expect(second[1]?.userIds).toEqual(["mentor-b"]);
  });
});

describe("review started", () => {
  it("moves open or assigned work to in review and tells the builder", () => {
    expect(statusForReviewStart("open")).toBe("in_review");
    expect(statusForReviewStart("assigned")).toBe("in_review");
    expect(statusForReviewStart("reviewed")).toBeNull();
    const [notice] = noticesForReviewStarted({
      requestId,
      requestedBy: "builder",
      ownerId: "owner",
    });
    expect(notice?.title).toBe("Your project is now under review");
    expect(notice?.ctaLabel).toBe("View Request");
    expect(notice?.userIds).toEqual(["builder", "owner"]);
    expect(notice?.category).toBe("builder");
    expect(
      canAssignedReviewerStart({
        status: "assigned",
        assignedReviewerId: "mentor",
        reviewerId: "mentor",
      }),
    ).toBe(true);
    expect(
      canAssignedReviewerStart({
        status: "assigned",
        assignedReviewerId: "mentor",
        reviewerId: "someone-else",
      }),
    ).toBe(false);
    expect(
      canAssignedReviewerStart({
        status: "open",
        assignedReviewerId: null,
        reviewerId: "mentor",
      }),
    ).toBe(true);
  });
});

describe("review submitted", () => {
  it("marks the request reviewed and tells the builder and the reviewer", () => {
    expect(statusForReviewSubmit("in_review")).toBe("reviewed");
    expect(statusForReviewSubmit("completed")).toBeNull();
    const notices = noticesForReviewSubmitted({
      requestId,
      projectId: "project-1",
      requestedBy: "builder",
      ownerId: "builder",
      reviewerId: "mentor",
      reviewId: "review-1",
    });
    const builder = notices.find((item) => item.type === "review_received");
    const reviewer = notices.find((item) => item.type === "review_published");
    expect(builder?.title).toBe("Your review is ready");
    expect(builder?.message).toBe(
      "Your review is ready. The project’s Trust Anchor now includes this review.",
    );
    expect(builder?.ctaLabel).toBe("View Review");
    expect(builder?.href).toBe("/projects/project-1/feedback");
    expect(builder?.userIds).toEqual(["builder"]);
    expect(reviewer?.title).toBe("Your review is now public");
    expect(reviewer?.message).toBe("Your review is now public.");
    expect(reviewer?.ctaLabel).toBe("View Review");
    expect(reviewer?.userIds).toEqual(["mentor"]);
    expect(reviewer?.category).toBe("reviewer");
  });
});

describe("reminder generation", () => {
  it("addresses only the assigned reviewer and can be sent again", () => {
    const reminder = noticeForReviewReminder({
      requestId,
      reviewerId: "mentor",
    });
    expect(reminder.title).toBe("Review reminder");
    expect(reminder.message).toBe("A review is still waiting for your feedback.");
    expect(reminder.ctaLabel).toBe("Open Request");
    expect(reminder.href).toBe(`/validations/${requestId}`);
    expect(reminder.userIds).toEqual(["mentor"]);
    expect(reminder.entityId).toBe(`${requestId}:reminder`);
  });
});

describe("email generation", () => {
  it("skips email for reputation and support, and queues lifecycle mail", () => {
    expect(initialEmailStatus(false)).toBe("skipped");
    expect(initialEmailStatus(true)).toBe("pending");
  });
});

describe("unread counts", () => {
  it("counts every unread row and ignores category", () => {
    const items = [
      note({ id: "1", type: "reputation_increased", is_read: false }),
      note({ id: "2", type: "support_ticket_updated", is_read: true }),
      note({ id: "3", type: "validation_request_received", is_read: false }),
    ];
    expect(items.filter(isNotificationUnread)).toHaveLength(2);
    expect(unreadCount(items)).toBe(2);
    expect(unreadCount(items.filter((item) => item.category === "builder"))).toBe(1);
  });
});

describe("legacy notification compatibility", () => {
  it("still renders reputation and support rows", () => {
    const reputation = mapNotification({
      id: "n1",
      user_id: "u1",
      type: "reputation_increased",
      title: "Reputation increased",
      message: "You earned points.",
      href: "/reputation",
      entity_type: "user",
      entity_id: "reputation_increased:review-1",
      is_read: false,
      created_at: "2026-01-01T00:00:00.000Z",
    });
    const support = mapNotification({
      id: "n2",
      user_id: "u1",
      type: "support_ticket_resolved",
      title: "Support ticket closed",
      message: "Your support ticket was closed.",
      href: "/support",
      entity_type: "support_ticket",
      entity_id: "6b58d97d-1a4f-4ffb-966b-6b49930fe5f6",
      is_read: false,
      created_at: "2026-01-02T00:00:00.000Z",
    });
    expect(reputation?.type).toBe("reputation_increased");
    expect(reputation?.category).toBe("system");
    expect(notificationHref(reputation!)).toBe("/reputation");
    expect(support?.category).toBe("system");
    expect(notificationHref(support!)).toBe(
      "/support/6b58d97d-1a4f-4ffb-966b-6b49930fe5f6",
    );
    expect(isNotificationUnread(reputation!)).toBe(true);
  });
});

function note(overrides: Partial<AppNotification> & Pick<AppNotification, "id" | "type" | "is_read">): AppNotification {
  const mapped = mapNotification({
    id: overrides.id,
    user_id: "u1",
    type: overrides.type,
    title: overrides.title ?? "Notice",
    message: "Saved",
    is_read: overrides.is_read,
    created_at: "2026-01-01T00:00:00.000Z",
  });
  if (!mapped) throw new Error("expected a notification");
  return { ...mapped, ...overrides };
}
