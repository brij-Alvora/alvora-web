import type { MentorStatus } from "@/lib/reputation/eligibility";

export const TRUST_ANCHOR_SOURCES = ["mentor", "builder"] as const;

export type TrustAnchorSource = (typeof TRUST_ANCHOR_SOURCES)[number];

export const TRUST_ANCHOR_OUTCOMES = {
  further: "Further validation recommended",
  additional: "Additional validation recommended",
  pilot: "Suitable for pilot feedback",
  consistent: "Core strengths consistently validated",
} as const;

export type TrustAnchorOutcome =
  (typeof TRUST_ANCHOR_OUTCOMES)[keyof typeof TRUST_ANCHOR_OUTCOMES];

export type TrustAnchorReviewInput = {
  id: string;
  source: TrustAnchorSource;
  rating: number;
  whatWorksWell: string | null;
  improvementAreas: string | null;
  recommendations: string | null;
  validationRequestId: string | null;
  createdAt: string;
  reviewerName: string | null;
  reviewerUsername: string | null;
  authorLabel?: string;
};

export type TrustAnchorStatement = {
  lines: string[];
  extra: number;
};

export type TrustAnchor = {
  reviewedOn: string;
  scope: string;
  evidence: string;
  validated: TrustAnchorStatement;
  suggestions: TrustAnchorStatement;
  confidence: string;
  outcome: TrustAnchorOutcome;
  reviews: TrustAnchorReviewInput[];
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const SOURCE_LABEL: Record<TrustAnchorSource, string> = {
  mentor: "Mentors",
  builder: "Builders",
};

const STATEMENT_LIMIT = 2;
const STATEMENT_LENGTH = 160;

export function snapshotReviewSource(input: {
  isFoundingMentor: boolean;
  mentorStatus?: MentorStatus | null;
}): TrustAnchorSource {
  if (input.isFoundingMentor || input.mentorStatus === "mentor") return "mentor";
  return "builder";
}

export function buildTrustAnchor(input: {
  reviews: TrustAnchorReviewInput[];
  requestTitles: Record<string, string>;
}): TrustAnchor | null {
  const reviews = [...input.reviews].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  if (reviews.length === 0) return null;

  const counts = countBySource(reviews);
  const groups = groupMeans(reviews);
  const agreement = agreementLevel(groups);
  const points = confidencePoints(counts, agreement);
  const band = agreement === "split" ? "Split" : pointBand(points);
  const breadth = reviewBreadth(counts);

  const latest = reviews[reviews.length - 1];
  return {
    reviewedOn: formatMonth(latest.createdAt),
    scope: scopeSentence(reviews, input.requestTitles),
    evidence: evidenceLine(counts),
    validated: consensusLines(reviews, "whatWorksWell"),
    suggestions: consensusLines(reviews, "recommendations"),
    confidence: confidenceLine(band, agreement, counts, groups),
    outcome: outcomePhrase(band, breadth, agreement),
    reviews: [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

function countBySource(reviews: TrustAnchorReviewInput[]) {
  return {
    mentor: reviews.filter((review) => review.source === "mentor").length,
    builder: reviews.filter((review) => review.source === "builder").length,
  };
}

function groupMeans(
  reviews: TrustAnchorReviewInput[],
): { source: TrustAnchorSource; count: number; mean: number }[] {
  return TRUST_ANCHOR_SOURCES.flatMap((source) => {
    const ratings = reviews
      .filter((review) => review.source === source)
      .map((review) => review.rating);
    if (ratings.length === 0) return [];
    const average =
      ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    return [{ source, count: ratings.length, mean: roundTenth(average * 2) }];
  });
}

type Agreement = "unestablished" | "close" | "partial" | "split";

function agreementLevel(
  groups: { count: number; mean: number }[],
): Agreement {
  const comparable = groups.filter((group) => group.count >= 2);
  if (comparable.length < 2) return "unestablished";
  let widest = 0;
  for (let index = 0; index < comparable.length; index += 1) {
    for (let other = index + 1; other < comparable.length; other += 1) {
      widest = Math.max(
        widest,
        Math.abs(comparable[index].mean - comparable[other].mean),
      );
    }
  }
  if (widest >= 1.5) return "split";
  if (widest <= 1) return "close";
  return "partial";
}

function confidencePoints(
  counts: { mentor: number; builder: number },
  agreement: Agreement,
) {
  const present = TRUST_ANCHOR_SOURCES.filter((source) => counts[source] > 0)
    .length;
  const diversity = present >= 2 ? 1 : 0;
  const agreementPoints = agreement === "close" ? 2 : 0;
  return (
    Math.min(counts.mentor * 2, 6) +
    Math.min(counts.builder, 3) +
    diversity +
    agreementPoints
  );
}

function pointBand(points: number): "Limited" | "Forming" | "Consistent" {
  if (points >= 11) return "Consistent";
  if (points >= 6) return "Forming";
  return "Limited";
}

function reviewBreadth(counts: { mentor: number; builder: number }): "narrow" | "partial" | "broad" {
  const present = TRUST_ANCHOR_SOURCES.filter((source) => counts[source] > 0)
    .length;
  if (present <= 1) return "narrow";
  if (counts.mentor >= 3 && counts.builder >= 5) return "broad";
  return "partial";
}

function outcomePhrase(
  band: "Limited" | "Forming" | "Consistent" | "Split",
  breadth: "narrow" | "partial" | "broad",
  agreement: Agreement,
): TrustAnchorOutcome {
  if (agreement === "split") return TRUST_ANCHOR_OUTCOMES.additional;
  if (band === "Limited" || breadth === "narrow") {
    return TRUST_ANCHOR_OUTCOMES.further;
  }
  if (band === "Consistent" && breadth === "broad" && agreement === "close") {
    return TRUST_ANCHOR_OUTCOMES.consistent;
  }
  if (band === "Forming" && breadth === "partial" && agreement === "close") {
    return TRUST_ANCHOR_OUTCOMES.pilot;
  }
  return TRUST_ANCHOR_OUTCOMES.additional;
}

function confidenceLine(
  band: "Limited" | "Forming" | "Consistent" | "Split",
  agreement: Agreement,
  counts: { mentor: number; builder: number },
  groups: { source: TrustAnchorSource; count: number; mean: number }[],
) {
  if (band === "Split") {
    const readings = groups
      .filter((group) => group.count >= 2)
      .map((group) => `${SOURCE_LABEL[group.source]} ${group.mean.toFixed(1)}`);
    return `Split. Review groups had differing perspectives. ${readings.join(". ")}.`;
  }
  if (band === "Limited") {
    const present = TRUST_ANCHOR_SOURCES.filter((source) => counts[source] > 0);
    if (present.length === 1) {
      const source = present[0];
      const count = counts[source];
      if (count === 1) {
        const reading = source === "mentor" ? "mentor" : "builder";
        return `Limited. One ${reading} reading. A second source has not agreed.`;
      }
      return `Limited. ${evidenceCount(count, source)}. A second source has not agreed.`;
    }
    return "Limited. The panel is still small.";
  }
  if (band === "Forming") {
    return agreement === "close"
      ? "Forming. The readings are close. The panel is still small."
      : "Forming. The panel is still small.";
  }
  const names = joinSources(
    TRUST_ANCHOR_SOURCES.filter((source) => counts[source] > 0),
  );
  return `Consistent. ${names} reached similar conclusions on this scope.`;
}

function evidenceLine(counts: { mentor: number; builder: number }) {
  return TRUST_ANCHOR_SOURCES.map((source) =>
    evidenceCount(counts[source], source),
  ).join(" · ");
}

function evidenceCount(count: number, source: TrustAnchorSource) {
  const noun = source === "mentor" ? "mentor review" : "builder review";
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function scopeSentence(
  reviews: TrustAnchorReviewInput[],
  requestTitles: Record<string, string>,
) {
  const ids = [
    ...new Set(
      reviews
        .map((review) => review.validationRequestId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const title = ids.length === 1 ? requestTitles[ids[0]]?.trim() : "";
  if (title) {
    return `Independent reviewers read the published project and the request "${title}".`;
  }
  return "Independent reviewers read the published project.";
}

function consensusLines(
  reviews: TrustAnchorReviewInput[],
  field: "whatWorksWell" | "recommendations",
): TrustAnchorStatement {
  const buckets = new Map<
    string,
    { text: string; createdAt: string; counts: Record<TrustAnchorSource, number> }
  >();

  for (const review of reviews) {
    const raw = review[field];
    if (!raw) continue;
    const text = raw.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const key = text.toLowerCase();
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        text: clip(text),
        createdAt: review.createdAt,
        counts: { mentor: 0, builder: 0 },
      });
    }
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.counts[review.source] += 1;
    if (review.createdAt < bucket.createdAt) {
      bucket.createdAt = review.createdAt;
      bucket.text = clip(text);
    }
  }

  const lines = [...buckets.values()]
    .map((bucket) => {
      const sources = TRUST_ANCHOR_SOURCES.filter(
        (source) => bucket.counts[source] >= 2,
      );
      return {
        sources,
        text: bucket.text,
        support: sources.reduce((sum, source) => sum + bucket.counts[source], 0),
        createdAt: bucket.createdAt,
      };
    })
    .filter((line) => line.sources.length > 0)
    .sort((a, b) => {
      const rank = lineRank(a.sources) - lineRank(b.sources);
      if (rank !== 0) return rank;
      if (b.support !== a.support) return b.support - a.support;
      return a.createdAt.localeCompare(b.createdAt);
    });

  return {
    lines: lines
      .slice(0, STATEMENT_LIMIT)
      .map((line) => `${joinSources(line.sources)}: ${line.text}`),
    extra: Math.max(0, lines.length - STATEMENT_LIMIT),
  };
}

function lineRank(sources: TrustAnchorSource[]) {
  if (sources.length >= 2) return 0;
  if (sources[0] === "mentor") return 1;
  return 2;
}

function joinSources(sources: TrustAnchorSource[]) {
  const names = TRUST_ANCHOR_SOURCES.filter((source) =>
    sources.includes(source),
  ).map((source) => SOURCE_LABEL[source]);
  if (names.length <= 1) return names[0] ?? "";
  const [first, ...rest] = names;
  const lowered = rest.map((name) => name.toLowerCase());
  if (lowered.length === 1) return `${first} and ${lowered[0]}`;
  return `${[first, ...lowered.slice(0, -1)].join(", ")}, and ${lowered[lowered.length - 1]}`;
}

function clip(value: string) {
  if (value.length <= STATEMENT_LENGTH) return value;
  return `${value.slice(0, STATEMENT_LENGTH - 1).trimEnd()}…`;
}

function formatMonth(isoDate: string) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function roundTenth(value: number) {
  return Math.round(value * 10) / 10;
}
