import { describe, expect, it } from "vitest";

import {
  allowedManualValidationStatuses,
  canManuallySetValidationStatus,
} from "@/lib/security/validation-status";

describe("validation status lock", () => {
  it("blocks completed → open", () => {
    expect(
      canManuallySetValidationStatus({
        from: "completed",
        to: "open",
        hasIndependentReview: true,
      }),
    ).toBe(false);
  });

  it("hides Open from completed validations", () => {
    expect(
      allowedManualValidationStatuses("completed", true),
    ).toEqual(["completed"]);
  });

  it("keeps assignment and reviewed as system transitions", () => {
    expect(
      canManuallySetValidationStatus({
        from: "open",
        to: "assigned",
        hasIndependentReview: false,
      }),
    ).toBe(false);
    expect(
      canManuallySetValidationStatus({
        from: "assigned",
        to: "reviewed",
        hasIndependentReview: true,
      }),
    ).toBe(false);
    expect(allowedManualValidationStatuses("open", false)).toEqual([
      "open",
      "in_review",
      "completed",
    ]);
  });

  it("allows completed → in_review only when qualifying reviews are gone", () => {
    expect(
      canManuallySetValidationStatus({
        from: "completed",
        to: "in_review",
        hasIndependentReview: false,
      }),
    ).toBe(true);
    expect(
      canManuallySetValidationStatus({
        from: "completed",
        to: "in_review",
        hasIndependentReview: true,
      }),
    ).toBe(false);
  });
});
