import type { AccountStatus, MentorStatus } from "@/lib/supabase/types";

import { MENTOR_ELIGIBILITY_POINTS } from "@/lib/reputation/rules";

export const MENTOR_PARTICIPATION_REVIEWS = 3;
export const MENTOR_PUBLISHED_PROJECTS = 1;

export type { MentorStatus };

export function asMentorStatus(value: unknown): MentorStatus {
  return value === "mentor" || value === "mentor_eligible" ? value : "builder";
}

export function evaluateMentorEligibility(input: {
  mentorStatus: MentorStatus;
  mentorEligibleAt: string | null;
  points: number;
  visibleReviewsOnOthers: number;
  publishedProjects: number;
  accountStatus: AccountStatus;
  now: string;
}): { mentorStatus: MentorStatus; mentorEligibleAt: string | null; changed: boolean } {
  if (input.mentorStatus === "mentor") {
    return {
      mentorStatus: "mentor",
      mentorEligibleAt: input.mentorEligibleAt,
      changed: false,
    };
  }

  if (input.mentorStatus === "mentor_eligible" || input.mentorEligibleAt) {
    return {
      mentorStatus: "mentor_eligible",
      mentorEligibleAt: input.mentorEligibleAt ?? input.now,
      changed: input.mentorStatus !== "mentor_eligible",
    };
  }

  const qualifies =
    input.accountStatus === "active" &&
    input.points >= MENTOR_ELIGIBILITY_POINTS &&
    input.visibleReviewsOnOthers >= MENTOR_PARTICIPATION_REVIEWS &&
    input.publishedProjects >= MENTOR_PUBLISHED_PROJECTS;

  if (!qualifies) {
    return {
      mentorStatus: "builder",
      mentorEligibleAt: null,
      changed: false,
    };
  }

  return {
    mentorStatus: "mentor_eligible",
    mentorEligibleAt: input.now,
    changed: true,
  };
}

export function canGrantMentor(input: {
  mentorStatus: MentorStatus;
  accountStatus: AccountStatus;
}): boolean {
  return input.mentorStatus === "mentor_eligible" && input.accountStatus === "active";
}
