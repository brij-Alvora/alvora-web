import type { MentorStatus } from "@/lib/reputation/eligibility";

export const PUBLIC_STANDINGS = [
  "Builder",
  "Mentor",
  "Founding Mentor Council",
] as const;

export type PublicStanding = (typeof PUBLIC_STANDINGS)[number];

export type MemberStanding = PublicStanding | "Mentor Eligible";

/**
 * Visitors see Builder, a granted Mentor, or the invited council.
 * Mentor Eligible stays off the public profile.
 */
export function publicStanding(input: {
  isFoundingMentor: boolean;
  mentorStatus?: MentorStatus | null;
}): PublicStanding {
  if (input.isFoundingMentor) return "Founding Mentor Council";
  if (input.mentorStatus === "mentor") return "Mentor";
  return "Builder";
}

/** The member's own pages may show Mentor Eligible. */
export function memberStanding(input: {
  isFoundingMentor: boolean;
  mentorStatus?: MentorStatus | null;
}): MemberStanding {
  if (input.isFoundingMentor) return "Founding Mentor Council";
  if (input.mentorStatus === "mentor") return "Mentor";
  if (input.mentorStatus === "mentor_eligible") return "Mentor Eligible";
  return "Builder";
}
