import { describe, expect, it } from "vitest";

import {
  canGrantMentor,
  evaluateMentorEligibility,
} from "@/lib/reputation/eligibility";

const now = "2026-12-06T12:00:00.000Z";

describe("mentor eligibility", () => {
  it("marks an active builder eligible when contribution, reviews, and a published project are all met", () => {
    expect(
      evaluateMentorEligibility({
        mentorStatus: "builder",
        mentorEligibleAt: null,
        points: 1000,
        visibleReviewsOnOthers: 3,
        publishedProjects: 1,
        accountStatus: "active",
        now,
      }),
    ).toEqual({
      mentorStatus: "mentor_eligible",
      mentorEligibleAt: now,
      changed: true,
    });
  });

  it("keeps a builder in place when any gate is missing", () => {
    expect(
      evaluateMentorEligibility({
        mentorStatus: "builder",
        mentorEligibleAt: null,
        points: 1000,
        visibleReviewsOnOthers: 3,
        publishedProjects: 0,
        accountStatus: "active",
        now,
      }).mentorStatus,
    ).toBe("builder");
    expect(
      evaluateMentorEligibility({
        mentorStatus: "builder",
        mentorEligibleAt: null,
        points: 1000,
        visibleReviewsOnOthers: 2,
        publishedProjects: 1,
        accountStatus: "active",
        now,
      }).mentorStatus,
    ).toBe("builder");
    expect(
      evaluateMentorEligibility({
        mentorStatus: "builder",
        mentorEligibleAt: null,
        points: 999,
        visibleReviewsOnOthers: 3,
        publishedProjects: 1,
        accountStatus: "active",
        now,
      }).mentorStatus,
    ).toBe("builder");
    expect(
      evaluateMentorEligibility({
        mentorStatus: "builder",
        mentorEligibleAt: null,
        points: 1000,
        visibleReviewsOnOthers: 3,
        publishedProjects: 1,
        accountStatus: "warned",
        now,
      }).mentorStatus,
    ).toBe("builder");
  });

  it("keeps eligibility after reputation or publishing declines", () => {
    const next = evaluateMentorEligibility({
      mentorStatus: "mentor_eligible",
      mentorEligibleAt: "2026-11-01T00:00:00.000Z",
      points: 40,
      visibleReviewsOnOthers: 0,
      publishedProjects: 0,
      accountStatus: "warned",
      now,
    });
    expect(next).toEqual({
      mentorStatus: "mentor_eligible",
      mentorEligibleAt: "2026-11-01T00:00:00.000Z",
      changed: false,
    });
    expect(
      canGrantMentor({
        mentorStatus: next.mentorStatus,
        accountStatus: "warned",
      }),
    ).toBe(false);
    expect(
      canGrantMentor({
        mentorStatus: next.mentorStatus,
        accountStatus: "active",
      }),
    ).toBe(true);
  });

  it("does not promote a granted mentor or an eligible member any further", () => {
    expect(
      evaluateMentorEligibility({
        mentorStatus: "mentor",
        mentorEligibleAt: "2026-11-01T00:00:00.000Z",
        points: 5000,
        visibleReviewsOnOthers: 20,
        publishedProjects: 2,
        accountStatus: "active",
        now,
      }).changed,
    ).toBe(false);
    expect(
      evaluateMentorEligibility({
        mentorStatus: "mentor_eligible",
        mentorEligibleAt: "2026-11-01T00:00:00.000Z",
        points: 5000,
        visibleReviewsOnOthers: 20,
        publishedProjects: 2,
        accountStatus: "active",
        now,
      }).mentorStatus,
    ).toBe("mentor_eligible");
  });

  it("allows a grant only for an eligible member in good standing", () => {
    expect(
      canGrantMentor({ mentorStatus: "mentor_eligible", accountStatus: "active" }),
    ).toBe(true);
    expect(
      canGrantMentor({ mentorStatus: "mentor_eligible", accountStatus: "warned" }),
    ).toBe(false);
    expect(
      canGrantMentor({ mentorStatus: "builder", accountStatus: "active" }),
    ).toBe(false);
    expect(
      canGrantMentor({ mentorStatus: "mentor", accountStatus: "active" }),
    ).toBe(false);
  });
});
