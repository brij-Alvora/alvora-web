import { describe, expect, it } from "vitest";

import {
  TRUST_ANCHOR_OUTCOMES,
  buildTrustAnchor,
  snapshotReviewSource,
  type TrustAnchorReviewInput,
  type TrustAnchorSource,
} from "@/lib/trust-anchor/build";

function review(input: {
  id: string;
  source: TrustAnchorSource;
  rating: number;
  whatWorksWell?: string | null;
  recommendations?: string | null;
  validationRequestId?: string | null;
  createdAt?: string;
}): TrustAnchorReviewInput {
  return {
    id: input.id,
    source: input.source,
    rating: input.rating,
    whatWorksWell: input.whatWorksWell ?? null,
    improvementAreas: null,
    recommendations: input.recommendations ?? null,
    validationRequestId: input.validationRequestId ?? "request-1",
    createdAt: input.createdAt ?? "2026-12-01T00:00:00.000Z",
    reviewerName: null,
    reviewerUsername: null,
  };
}

function anchor(reviews: TrustAnchorReviewInput[], title = "First-run onboarding") {
  return buildTrustAnchor({
    reviews,
    requestTitles: { "request-1": title },
  });
}

describe("snapshotReviewSource", () => {
  it("keeps a founding mentor review in the mentor source", () => {
    expect(
      snapshotReviewSource({
        isFoundingMentor: true,
        mentorStatus: "builder",
      }),
    ).toBe("mentor");
  });

  it("keeps an eligible builder in the builder source", () => {
    expect(
      snapshotReviewSource({
        isFoundingMentor: false,
        mentorStatus: "mentor_eligible",
      }),
    ).toBe("builder");
  });

  it("records a granted mentor review as a mentor review", () => {
    expect(
      snapshotReviewSource({
        isFoundingMentor: false,
        mentorStatus: "mentor",
      }),
    ).toBe("mentor");
  });
});

describe("buildTrustAnchor", () => {
  it("returns nothing when there are no visible reviews", () => {
    expect(anchor([])).toBeNull();
  });

  it("reads one mentor review as limited evidence", () => {
    const result = anchor([
      review({ id: "m1", source: "mentor", rating: 5, createdAt: "2026-12-04T00:00:00.000Z" }),
    ]);
    expect(result?.evidence).toBe(
      "1 mentor review · 0 builder reviews",
    );
    expect(result?.confidence).toBe(
      "Limited. One mentor reading. A second source has not agreed.",
    );
    expect(result?.outcome).toBe(TRUST_ANCHOR_OUTCOMES.further);
    expect(result?.reviewedOn).toBe("Dec 2026");
    expect(result?.scope).toBe(
      'Independent reviewers read the published project and the request "First-run onboarding".',
    );
    expect(result?.validated.lines).toEqual([]);
  });

  it("reads two mentors and three close peers as pilot feedback", () => {
    const result = anchor([
      review({ id: "m1", source: "mentor", rating: 5 }),
      review({ id: "m2", source: "mentor", rating: 5 }),
      review({ id: "p1", source: "builder", rating: 5 }),
      review({ id: "p2", source: "builder", rating: 4 }),
      review({ id: "p3", source: "builder", rating: 5 }),
    ]);
    expect(result?.evidence).toBe(
      "2 mentor reviews · 3 builder reviews",
    );
    expect(result?.confidence).toBe(
      "Forming. The readings are close. The panel is still small.",
    );
    expect(result?.outcome).toBe(TRUST_ANCHOR_OUTCOMES.pilot);
  });

  it("reads three mentors and five close peers as consistent strengths", () => {
    const result = anchor([
      ...[4, 4, 5].map((rating, index) =>
        review({ id: `m${index}`, source: "mentor", rating }),
      ),
      ...[4, 4, 4, 4, 5].map((rating, index) =>
        review({ id: `p${index}`, source: "builder", rating }),
      ),
    ]);
    expect(result?.confidence).toBe(
      "Consistent. Mentors and builders reached similar conclusions on this scope.",
    );
    expect(result?.outcome).toBe(TRUST_ANCHOR_OUTCOMES.consistent);
  });

  it("preserves a split and asks for additional validation", () => {
    const result = anchor([
      review({ id: "m1", source: "mentor", rating: 5 }),
      review({ id: "m2", source: "mentor", rating: 5 }),
      review({ id: "p1", source: "builder", rating: 3 }),
      review({ id: "p2", source: "builder", rating: 3 }),
      review({ id: "p3", source: "builder", rating: 3 }),
    ]);
    expect(result?.confidence).toBe(
      "Split. Review groups had differing perspectives. Mentors 10.0. Builders 6.0.",
    );
    expect(result?.outcome).toBe(TRUST_ANCHOR_OUTCOMES.additional);
  });

  it("does not treat a mid-range gap as agreement or a split", () => {
    const result = anchor([
      review({ id: "m1", source: "mentor", rating: 5 }),
      review({ id: "m2", source: "mentor", rating: 5 }),
      review({ id: "p1", source: "builder", rating: 4 }),
      review({ id: "p2", source: "builder", rating: 5 }),
      review({ id: "p3", source: "builder", rating: 4 }),
    ]);
    expect(result?.confidence).toBe("Forming. The panel is still small.");
    expect(result?.outcome).toBe(TRUST_ANCHOR_OUTCOMES.additional);
  });

  it("asks for further validation when only mentors have reviewed", () => {
    const result = anchor([
      review({ id: "m1", source: "mentor", rating: 5 }),
      review({ id: "m2", source: "mentor", rating: 5 }),
      review({ id: "m3", source: "mentor", rating: 5 }),
    ]);
    expect(result?.outcome).toBe(TRUST_ANCHOR_OUTCOMES.further);
  });

  it("repeats a strength only when the same source wrote it twice", () => {
    const result = anchor([
      review({
        id: "m1",
        source: "mentor",
        rating: 5,
        whatWorksWell: "Technical architecture holds together.",
        createdAt: "2026-12-02T00:00:00.000Z",
      }),
      review({
        id: "m2",
        source: "mentor",
        rating: 4,
        whatWorksWell: "technical   architecture holds together.",
        createdAt: "2026-12-03T00:00:00.000Z",
      }),
      review({
        id: "p1",
        source: "builder",
        rating: 4,
        whatWorksWell: "Onboarding is clear.",
      }),
    ]);
    expect(result?.validated.lines).toEqual([
      "Mentors: Technical architecture holds together.",
    ]);
    expect(result?.suggestions.lines).toEqual([]);
  });

  it("attributes a statement both sources repeated", () => {
    const shared = "Improve the setup documentation.";
    const result = anchor([
      review({ id: "m1", source: "mentor", rating: 5, recommendations: shared }),
      review({ id: "m2", source: "mentor", rating: 4, recommendations: shared }),
      review({ id: "p1", source: "builder", rating: 4, recommendations: shared }),
      review({ id: "p2", source: "builder", rating: 4, recommendations: shared }),
    ]);
    expect(result?.suggestions.lines).toEqual([`Mentors and builders: ${shared}`]);
  });

  it("keeps the two highest-priority repeated statements", () => {
    const result = anchor([
      review({
        id: "m1",
        source: "mentor",
        rating: 5,
        whatWorksWell: "Shared by both",
        recommendations: "Mentor only",
      }),
      review({
        id: "m2",
        source: "mentor",
        rating: 5,
        whatWorksWell: "Shared by both",
        recommendations: "Mentor only",
      }),
      review({
        id: "p1",
        source: "builder",
        rating: 4,
        whatWorksWell: "Shared by both",
        recommendations: "Peer only",
      }),
      review({
        id: "p2",
        source: "builder",
        rating: 4,
        whatWorksWell: "Shared by both",
        recommendations: "Peer only",
      }),
      review({
        id: "r1",
        source: "builder",
        rating: 4,
        recommendations: "Reviewer only",
      }),
      review({
        id: "r2",
        source: "builder",
        rating: 4,
        recommendations: "Reviewer only",
      }),
    ]);
    expect(result?.validated.lines).toEqual(["Mentors and builders: Shared by both"]);
    expect(result?.suggestions.lines).toEqual([
      "Mentors: Mentor only",
      "Builders: Peer only",
    ]);
    expect(result?.suggestions.extra).toBe(1);
  });

  it("names a single request and omits the title when reviews cover more than one", () => {
    const single = anchor([
      review({ id: "m1", source: "mentor", rating: 4 }),
    ]);
    expect(single?.scope).toContain("First-run onboarding");

    const mixed = buildTrustAnchor({
      reviews: [
        review({ id: "m1", source: "mentor", rating: 4, validationRequestId: "a" }),
        review({ id: "p1", source: "builder", rating: 4, validationRequestId: "b" }),
      ],
      requestTitles: { a: "One", b: "Two" },
    });
    expect(mixed?.scope).toBe(
      "Independent reviewers read the published project.",
    );
  });
});
