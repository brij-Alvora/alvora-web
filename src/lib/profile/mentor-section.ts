import type { FlywheelIntent } from "@/lib/onboarding/flywheel";

export type MentorSectionVisibility = "hidden" | "collapsed" | "expanded";

export const REVIEWER_MENTOR_PROFILE_COPY = [
  "You can write reviews with this account. Add review expertise if you'd like builders to understand what you review best.",
  "This does not make you a Founding Mentor.",
] as const;

export const FOUNDING_MENTOR_PROFILE_COPY = [
  "Part of your Founding Mentor credential.",
  "Granted by Alvora, not claimed here.",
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
