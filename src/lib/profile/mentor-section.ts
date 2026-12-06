import type { FlywheelIntent } from "@/lib/onboarding/flywheel";

export type MentorSectionVisibility = "hidden" | "collapsed" | "expanded";

export const REVIEWER_MENTOR_PROFILE_COPY = [
  "You can write reviews with this account. Add review expertise if you'd like builders to understand what you review best.",
  "This does not place you on the Founding Mentor Council, and it does not grant Mentor.",
] as const;

export const FOUNDING_MENTOR_PROFILE_COPY = [
  "Part of your Founding Mentor Council seat.",
  "Granted by invitation. A Mentor grant is separate.",
] as const;

export function mentorSectionVisibility(input: {
  isFoundingMentor: boolean;
  intent: FlywheelIntent;
}): MentorSectionVisibility {
  if (input.isFoundingMentor) return "expanded";
  if (input.intent === "reviewer") return "collapsed";
  return "hidden";
}

export function mentorProfileCopy(isFoundingMentor: boolean) {
  return isFoundingMentor
    ? FOUNDING_MENTOR_PROFILE_COPY
    : REVIEWER_MENTOR_PROFILE_COPY;
}
