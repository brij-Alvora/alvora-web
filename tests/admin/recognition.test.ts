import { describe, expect, it } from "vitest";

import {
  adminRecognition,
  countMentorEligible,
  getPointsRange,
  legacyLevelToPointsRangeKey,
  matchesPointsRangeKey,
  pointRangeDistribution,
  recognitionDistribution,
  recognitionFilterParam,
  resolvePointsFilter,
} from "@/lib/admin/recognition";
import { getReputationBand } from "@/lib/reputation/rules";

describe("admin recognition classification", () => {
  it("gives Council precedence over Mentor and Builder", () => {
    expect(
      adminRecognition({
        isFoundingMentor: true,
        mentorStatus: "mentor",
      }),
    ).toBe("Founding Mentor Council");
    expect(
      adminRecognition({
        isFoundingMentor: true,
        mentorStatus: "builder",
      }),
    ).toBe("Founding Mentor Council");
  });

  it("classifies granted Mentors separately from Builders", () => {
    expect(
      adminRecognition({
        isFoundingMentor: false,
        mentorStatus: "mentor",
      }),
    ).toBe("Mentor");
    expect(
      adminRecognition({
        isFoundingMentor: false,
        mentorStatus: "builder",
      }),
    ).toBe("Builder");
    expect(
      adminRecognition({
        isFoundingMentor: false,
        mentorStatus: "mentor_eligible",
      }),
    ).toBe("Builder");
  });

  it("keeps recognition counts mutually exclusive", () => {
    const rows = [
      { isFoundingMentor: true, mentorStatus: "builder" as const },
      { isFoundingMentor: true, mentorStatus: "mentor" as const },
      { isFoundingMentor: false, mentorStatus: "mentor" as const },
      { isFoundingMentor: false, mentorStatus: "mentor_eligible" as const },
      { isFoundingMentor: false, mentorStatus: "builder" as const },
    ];
    const distribution = recognitionDistribution(rows);
    expect(distribution).toEqual([
      { label: "Builder", value: 2 },
      { label: "Mentor", value: 1 },
      { label: "Founding Mentor Council", value: 2 },
    ]);
    expect(distribution.reduce((sum, row) => sum + row.value, 0)).toBe(rows.length);
  });

  it("counts Mentor Eligible privately and excludes Council", () => {
    expect(
      countMentorEligible([
        { isFoundingMentor: false, mentorStatus: "mentor_eligible" },
        { isFoundingMentor: true, mentorStatus: "mentor_eligible" },
        { isFoundingMentor: false, mentorStatus: "mentor" },
        { isFoundingMentor: false, mentorStatus: "builder" },
      ]),
    ).toBe(1);
  });
});

describe("admin point ranges", () => {
  it("maps points into unlabeled ranges", () => {
    expect(getPointsRange(0).label).toBe("0–99");
    expect(getPointsRange(99).label).toBe("0–99");
    expect(getPointsRange(100).label).toBe("100–249");
    expect(getPointsRange(249).label).toBe("100–249");
    expect(getPointsRange(250).label).toBe("250–499");
    expect(getPointsRange(500).label).toBe("500–999");
    expect(getPointsRange(999).label).toBe("500–999");
    expect(getPointsRange(1000).label).toBe("1,000+");
    expect(getPointsRange(5000).label).toBe("1,000+");
  });

  it("does not use recognition labels for point ranges", () => {
    const labels = pointRangeDistribution([0, 100, 250, 500, 1000]).map(
      (row) => row.label,
    );
    expect(labels).toEqual(["0–99", "100–249", "250–499", "500–999", "1,000+"]);
    expect(labels.join(" ")).not.toMatch(/Contributor|Creator|Expert|Eligible/);
  });

  it("filters by point range keys without changing totals", () => {
    expect(matchesPointsRangeKey(42, "0-99")).toBe(true);
    expect(matchesPointsRangeKey(100, "0-99")).toBe(false);
    expect(matchesPointsRangeKey(1000, "1000+")).toBe(true);
    expect(matchesPointsRangeKey(999, "1000+")).toBe(false);
  });

  it("preserves existing point band thresholds from reputation rules", () => {
    expect(getReputationBand(0).min).toBe(0);
    expect(getReputationBand(100).min).toBe(100);
    expect(getReputationBand(250).min).toBe(250);
    expect(getReputationBand(500).min).toBe(500);
    expect(getReputationBand(1000).min).toBe(1000);
  });
});

describe("admin recognition filter params", () => {
  it("maps recognition labels to user filters", () => {
    expect(recognitionFilterParam("Builder")).toBe("builder");
    expect(recognitionFilterParam("Mentor")).toBe("granted");
    expect(recognitionFilterParam("Founding Mentor Council")).toBe("founding");
  });
});

describe("legacy Admin level URLs", () => {
  it("maps old level names to point ranges, not recognition", () => {
    expect(legacyLevelToPointsRangeKey("Builder")).toBe("0-99");
    expect(legacyLevelToPointsRangeKey("Contributor")).toBe("100-249");
    expect(legacyLevelToPointsRangeKey("Creator")).toBe("250-499");
    expect(legacyLevelToPointsRangeKey("Expert")).toBe("500-999");
    expect(legacyLevelToPointsRangeKey("Eligible")).toBe("1000+");
    expect(legacyLevelToPointsRangeKey("Mentor")).toBeNull();
    expect(legacyLevelToPointsRangeKey("Founding Mentor Council")).toBeNull();
  });

  it("prefers explicit points filters over legacy level", () => {
    expect(
      resolvePointsFilter({ points: "500-999", legacyLevel: "Builder" }),
    ).toBe("500-999");
    expect(resolvePointsFilter({ points: "", legacyLevel: "Builder" })).toBe(
      "0-99",
    );
    expect(resolvePointsFilter({ points: "", legacyLevel: "Eligible" })).toBe(
      "1000+",
    );
  });

  it("keeps legacy Builder as a 0–99 points filter", () => {
    const key = resolvePointsFilter({ legacyLevel: "Builder" });
    expect(matchesPointsRangeKey(70, key)).toBe(true);
    expect(matchesPointsRangeKey(100, key)).toBe(false);
    expect(
      adminRecognition({
        isFoundingMentor: true,
        mentorStatus: "builder",
      }),
    ).toBe("Founding Mentor Council");
  });
});
