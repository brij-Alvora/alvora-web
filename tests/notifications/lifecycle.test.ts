import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { categoryForNotificationType } from "@/lib/notifications/categories";
import {
  renderNotificationEmail,
  renderNotificationEmailText,
} from "@/lib/notifications/email-template";
import { LIFECYCLE_COPY } from "@/lib/notifications/events";
import { isReviewReminderDue } from "@/lib/notifications/reminder-rules";
import { NOTIFICATION_TYPES } from "@/lib/notifications/types";

const SQL = readFileSync(
  path.resolve(
    "supabase/migrations/20261202_review_lifecycle_notifications.sql",
  ),
  "utf8",
);

describe("review lifecycle schema", () => {
  it("stores the five-step status model and assignment clock", () => {
    expect(SQL).toContain(
      "CHECK (status IN ('open', 'assigned', 'in_review', 'reviewed', 'completed'))",
    );
    expect(SQL).toContain("assigned_reviewer_id");
    expect(SQL).toContain("assigned_at");
    expect(SQL).toContain("review_started_at");
    expect(SQL).toContain("reviewed_at");
    expect(SQL).toContain("last_reminded_at");
    expect(SQL).toContain("reviewer_intent boolean");
  });

  it("allows reminder repeats and indexes pending email", () => {
    expect(SQL).toContain("'review_reminder'");
    expect(SQL).toContain("notifications_email_pending_idx");
    expect(SQL).toContain("notifications_user_category_created_idx");
    expect(SQL).toContain(
      "type NOT IN ('support_ticket_updated', 'review_reminder')",
    );
  });

  it("does not rewrite existing requests or delete notifications", () => {
    expect(SQL).not.toMatch(/UPDATE\s+public\.validation_requests/i);
    expect(SQL).not.toMatch(/DELETE\s+FROM\s+public\.notifications/i);
    expect(SQL).toContain("SET category = CASE");
    expect(SQL).toContain("WHERE category IS NULL");
  });

  it("keeps every lifecycle type in the app union and the check constraint", () => {
    for (const event of Object.values(LIFECYCLE_COPY)) {
      expect(NOTIFICATION_TYPES).toContain(event.type);
      expect(SQL).toContain(`'${event.type}'`);
    }
  });
});

describe("lifecycle copy", () => {
  it("uses the builder and reviewer subjects", () => {
    expect(LIFECYCLE_COPY.requestReceived.subject).toBe(
      "Validation request received",
    );
    expect(LIFECYCLE_COPY.reviewerAssigned.subject).toBe(
      "Someone has been assigned to review your project",
    );
    expect(LIFECYCLE_COPY.reviewStarted.subject).toBe(
      "Your project is now under review",
    );
    expect(LIFECYCLE_COPY.reviewReady.subject).toBe("Your review is ready");
    expect(LIFECYCLE_COPY.reviewReady.ctaLabel).toBe("View Review");
    expect(LIFECYCLE_COPY.opportunity.ctaLabel).toBe("Review Project");
    expect(LIFECYCLE_COPY.invited.ctaLabel).toBe("Open Request");
    expect(LIFECYCLE_COPY.reminder.message).toBe(
      "A review is still waiting for your feedback.",
    );
    expect(LIFECYCLE_COPY.published.subject).toBe("Your review is now public");
    expect(LIFECYCLE_COPY.needsAssignment.ctaLabel).toBe(
      "Open Validation Request",
    );
  });

  it("files events into notification center categories", () => {
    expect(categoryForNotificationType("validation_request_received")).toBe(
      "builder",
    );
    expect(categoryForNotificationType("review_invited")).toBe("reviewer");
    expect(categoryForNotificationType("review_published")).toBe("reviewer");
    expect(categoryForNotificationType("validation_needs_assignment")).toBe(
      "system",
    );
    expect(categoryForNotificationType("review_appreciated")).toBe("mentor");
  });
});

describe("review reminder rule", () => {
  const now = new Date("2026-12-02T12:00:00.000Z");

  it("waits until the quiet period has passed", () => {
    expect(
      isReviewReminderDue({
        status: "assigned",
        assignedAt: "2026-12-01T12:00:00.000Z",
        lastRemindedAt: null,
        hasReview: false,
        now,
        quietDays: 3,
      }),
    ).toBe(false);
  });

  it("reminds an assigned reviewer with no review", () => {
    expect(
      isReviewReminderDue({
        status: "assigned",
        assignedAt: "2026-11-20T12:00:00.000Z",
        lastRemindedAt: null,
        hasReview: false,
        now,
        quietDays: 3,
      }),
    ).toBe(true);
  });

  it("stops once a review exists or a reminder was just sent", () => {
    expect(
      isReviewReminderDue({
        status: "in_review",
        assignedAt: "2026-11-20T12:00:00.000Z",
        lastRemindedAt: null,
        hasReview: true,
        now,
        quietDays: 3,
      }),
    ).toBe(false);
    expect(
      isReviewReminderDue({
        status: "assigned",
        assignedAt: "2026-11-20T12:00:00.000Z",
        lastRemindedAt: "2026-12-01T12:00:00.000Z",
        hasReview: false,
        now,
        quietDays: 3,
      }),
    ).toBe(false);
  });
});

describe("notification email", () => {
  it("renders the Alvora header, message, and deep link", () => {
    const html = renderNotificationEmail({
      preview: LIFECYCLE_COPY.reviewReady.subject,
      heading: LIFECYCLE_COPY.reviewReady.subject,
      message: LIFECYCLE_COPY.reviewReady.message,
      category: "builder",
      ctaLabel: "View Review",
      ctaUrl: "https://www.alvora-labs.com/projects/p1/feedback",
    });
    expect(html).toContain("Alvora");
    expect(html).toContain("apex-bar.png");
    expect(html).toContain("Your review is ready");
    expect(html).toContain("background-color:#0f766e");
    expect(html).toContain(
      "https://www.alvora-labs.com/projects/p1/feedback",
    );
    expect(html).toContain(">View Review<");
    expect(html).toContain("https://www.alvora-labs.com/privacy");
    expect(html).not.toContain("<script");

    const text = renderNotificationEmailText({
      preview: LIFECYCLE_COPY.invited.subject,
      heading: LIFECYCLE_COPY.invited.subject,
      message: LIFECYCLE_COPY.invited.message,
      category: "reviewer",
      ctaLabel: "Open Request",
      ctaUrl: "https://www.alvora-labs.com/validations/r1",
    });
    expect(text).toContain("Open Request: https://www.alvora-labs.com/validations/r1");
  });

  it("escapes message content", () => {
    const html = renderNotificationEmail({
      preview: "Safe",
      heading: "Safe",
      message: "<script>alert(1)</script>",
      category: "system",
    });
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>alert");
  });
});
