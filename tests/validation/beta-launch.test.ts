import { describe, expect, it } from "vitest";

import {
  PUBLISH_BEFORE_VALIDATION,
  REVIEW_REQUESTED_COPY,
  REVIEW_REQUESTED_TITLE,
  REVIEWER_EMPTY_QUEUE_COPY,
  isPublishedForValidation,
  publishedProjectsForValidation,
} from "@/lib/validation/beta-launch";

describe("published-only validation requests", () => {
  it("blocks drafts and allows published projects", () => {
    expect(isPublishedForValidation("draft")).toBe(false);
    expect(isPublishedForValidation("published")).toBe(true);
    expect(
      publishedProjectsForValidation([
        { id: "1", status: "draft" },
        { id: "2", status: "published" },
      ]).map((project) => project.id),
    ).toEqual(["2"]);
  });

  it("uses the launch copy for the draft block", () => {
    expect(PUBLISH_BEFORE_VALIDATION).toBe(
      "Publish this project before requesting validation.",
    );
  });
});

describe("founder-matched request copy", () => {
  it("does not imply an SLA", () => {
    expect(REVIEW_REQUESTED_TITLE).toBe("Review requested.");
    expect(REVIEW_REQUESTED_COPY.join(" ")).not.toMatch(/24|72|SLA/i);
  });
});

describe("reviewer empty queue copy", () => {
  it("does not tell reviewers to create a project", () => {
    expect(REVIEWER_EMPTY_QUEUE_COPY.join(" ").toLowerCase()).not.toContain(
      "project",
    );
  });
});
