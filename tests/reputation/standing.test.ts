import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  MENTOR_ELIGIBILITY_POINTS,
  getReputationBand,
} from "@/lib/reputation/rules";
import { memberStanding, publicStanding } from "@/lib/reputation/standing";
import { snapshotReviewSource } from "@/lib/trust-anchor/build";

const SQL = readFileSync(
  path.resolve("supabase/migrations/20261206_mentor_eligibility.sql"),
  "utf8",
);

describe("public standing", () => {
  it("keeps a high point total as a builder until mentor recognition is granted", () => {
    expect(getReputationBand(MENTOR_ELIGIBILITY_POINTS).name).toBe("Eligible");
    expect(getReputationBand(5000).name).not.toBe("Mentor");
    expect(
      publicStanding({
        isFoundingMentor: false,
        mentorStatus: "mentor_eligible",
      }),
    ).toBe("Builder");
    expect(
      memberStanding({
        isFoundingMentor: false,
        mentorStatus: "mentor_eligible",
      }),
    ).toBe("Mentor Eligible");
  });

  it("shows Mentor only when the recognition is granted", () => {
    expect(
      publicStanding({
        isFoundingMentor: false,
        mentorStatus: "mentor",
      }),
    ).toBe("Mentor");
  });

  it("keeps Founding Mentor Council invitation-only", () => {
    expect(
      publicStanding({
        isFoundingMentor: true,
        mentorStatus: "builder",
      }),
    ).toBe("Founding Mentor Council");
    expect(
      publicStanding({
        isFoundingMentor: true,
        mentorStatus: "mentor",
      }),
    ).toBe("Founding Mentor Council");
  });
});

describe("review source snapshot", () => {
  it("stores mentor only for a granted mentor or a council member", () => {
    expect(
      snapshotReviewSource({
        isFoundingMentor: true,
        mentorStatus: "builder",
      }),
    ).toBe("mentor");
    expect(
      snapshotReviewSource({
        isFoundingMentor: false,
        mentorStatus: "mentor",
      }),
    ).toBe("mentor");
    expect(
      snapshotReviewSource({
        isFoundingMentor: false,
        mentorStatus: "mentor_eligible",
      }),
    ).toBe("builder");
  });

  it("freezes the snapshot in the database and does not promote from points", () => {
    expect(SQL).toContain("NEW.review_source := 'mentor'");
    expect(SQL).toContain("NEW.review_source := OLD.review_source");
    expect(SQL).toContain("owned.status = 'published'");
    expect(SQL).toContain("mentor_status = 'mentor_eligible'");
    expect(SQL).not.toMatch(/mentor_status = 'mentor'(?!_)/);
    expect(SQL).toContain("NEW.mentor_status := 'builder'");
    expect(SQL).toContain("NEW.mentor_status := OLD.mentor_status");
  });
});
