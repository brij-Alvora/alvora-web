import type { MentorStatus } from "@/lib/reputation/eligibility";
import {
  PUBLIC_STANDINGS,
  publicStanding,
  type PublicStanding,
} from "@/lib/reputation/standing";

export const REPUTATION_POINT_RANGES = [
  { key: "0-99", label: "0–99", min: 0, max: 99 },
  { key: "100-249", label: "100–249", min: 100, max: 249 },
  { key: "250-499", label: "250–499", min: 250, max: 499 },
  { key: "500-999", label: "500–999", min: 500, max: 999 },
  { key: "1000+", label: "1,000+", min: 1000, max: null },
] as const;

export type ReputationPointRangeKey =
  (typeof REPUTATION_POINT_RANGES)[number]["key"];

export type ReputationPointRange = (typeof REPUTATION_POINT_RANGES)[number];

/** Admin recognition uses the public standing labels. Mentor Eligible stays private. */
export function adminRecognition(input: {
  isFoundingMentor: boolean;
  mentorStatus?: MentorStatus | null;
}): PublicStanding {
  return publicStanding(input);
}

export function getPointsRange(score: number): ReputationPointRange {
  const safeScore = Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
  return (
    [...REPUTATION_POINT_RANGES].reverse().find((range) => safeScore >= range.min) ??
    REPUTATION_POINT_RANGES[0]
  );
}

export function matchesPointsRangeKey(points: number, key: string) {
  const range = REPUTATION_POINT_RANGES.find((item) => item.key === key);
  if (!range) return false;
  if (points < range.min) return false;
  if (range.max == null) return true;
  return points <= range.max;
}

export function emptyRecognitionCounts(): Record<PublicStanding, number> {
  return {
    Builder: 0,
    Mentor: 0,
    "Founding Mentor Council": 0,
  };
}

export function emptyPointRangeCounts(): Record<ReputationPointRangeKey, number> {
  return {
    "0-99": 0,
    "100-249": 0,
    "250-499": 0,
    "500-999": 0,
    "1000+": 0,
  };
}

export function recognitionDistribution(
  rows: Array<{
    isFoundingMentor: boolean;
    mentorStatus?: MentorStatus | null;
  }>,
) {
  const counts = emptyRecognitionCounts();
  for (const row of rows) {
    const label = adminRecognition(row);
    counts[label] += 1;
  }
  return PUBLIC_STANDINGS.map((label) => ({
    label,
    value: counts[label],
  }));
}

export function pointRangeDistribution(pointsList: number[]) {
  const counts = emptyPointRangeCounts();
  for (const points of pointsList) {
    const range = getPointsRange(points);
    counts[range.key] += 1;
  }
  return REPUTATION_POINT_RANGES.map((range) => ({
    label: range.label,
    value: counts[range.key],
    key: range.key,
  }));
}

/** Private Admin metric. Council seats are excluded. */
export function countMentorEligible(
  rows: Array<{
    isFoundingMentor: boolean;
    mentorStatus?: MentorStatus | null;
  }>,
) {
  return rows.filter(
    (row) =>
      !row.isFoundingMentor && row.mentorStatus === "mentor_eligible",
  ).length;
}

export function recognitionFilterParam(label: PublicStanding) {
  if (label === "Founding Mentor Council") return "founding";
  if (label === "Mentor") return "granted";
  return "builder";
}

/**
 * Legacy Admin URLs used ?level=Builder|Contributor|Creator|Expert|Eligible.
 * Those names were point bands, not recognition. Keep them as point filters.
 */
const LEGACY_LEVEL_TO_POINTS: Record<string, ReputationPointRangeKey> = {
  Builder: "0-99",
  Contributor: "100-249",
  Creator: "250-499",
  Expert: "500-999",
  Eligible: "1000+",
};

export function legacyLevelToPointsRangeKey(level: string) {
  return LEGACY_LEVEL_TO_POINTS[level] ?? null;
}

export function resolvePointsFilter(input: {
  points?: string | null;
  legacyLevel?: string | null;
}) {
  const points = input.points?.trim() ?? "";
  if (points) return points;
  const legacy = input.legacyLevel?.trim() ?? "";
  if (!legacy) return "";
  return legacyLevelToPointsRangeKey(legacy) ?? "";
}
