import { describe, expect, it } from "vitest";

import {
  FOUNDING_MENTOR_PROFILE_COPY,
  REVIEWER_MENTOR_PROFILE_COPY,
  mentorProfileCopy,
  mentorSectionVisibility,
} from "@/lib/profile/mentor-section";
import { getProfileCompletion } from "@/lib/profile/presentation";
import { profileSchemaFor } from "@/lib/validations/profile";
import type { Profile } from "@/lib/supabase/types";

function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "user-1",
    user_id: "user-1",
    username: "builder",
    full_name: "Ada Builder",
    headline: "Ships agents",
    bio: "I build AI products.",
    location: "Lisbon",
    website: "https://example.com",
    github_url: "https://github.com/ada",
    linkedin_url: "https://linkedin.com/in/ada",
    avatar_url: "https://example.com/ada.png",
    city: null,
    country: null,
    reputation_score: 0,
    role: "user",
    account_status: "active",
    is_founding_mentor: false,
    mentor_status: "builder",
    mentor_eligible_at: null,
    mentor_granted_at: null,
    mentor_granted_by: null,
    expertise: ["Agents"],
    mentor_statement: "I review early AI products for readiness.",
    why_i_mentor: "Early builders need a direct read.",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("mentor section visibility", () => {
  it("hides mentor fields for default builders", () => {
    expect(
      mentorSectionVisibility({ isFoundingMentor: false, intent: "builder" }),
    ).toBe("hidden");
  });

  it("collapses mentor fields for reviewer intent", () => {
    expect(
      mentorSectionVisibility({ isFoundingMentor: false, intent: "reviewer" }),
    ).toBe("collapsed");
  });

  it("expands mentor fields for Founding Mentors", () => {
    expect(
      mentorSectionVisibility({ isFoundingMentor: true, intent: "builder" }),
    ).toBe("expanded");
    expect(
      mentorSectionVisibility({ isFoundingMentor: true, intent: "reviewer" }),
    ).toBe("expanded");
  });
});

describe("profile completion", () => {
  it("ignores mentor fields", () => {
    const complete = getProfileCompletion(profile());
    const withoutMentorCopy = getProfileCompletion(
      profile({
        expertise: [],
        mentor_statement: null,
        why_i_mentor: null,
      }),
    );

    expect(complete.percent).toBe(100);
    expect(withoutMentorCopy.percent).toBe(100);
    expect(complete.total).toBe(9);
  });
});

describe("Mentor Profile copy", () => {
  it("keeps reviewer copy optional and not a credential", () => {
    expect(mentorProfileCopy(false)).toEqual(REVIEWER_MENTOR_PROFILE_COPY);
    expect(REVIEWER_MENTOR_PROFILE_COPY[1]).toBe(
      "This does not place you on the Founding Mentor Council, and it does not grant Mentor.",
    );
  });

  it("keeps Founding Mentor copy as a granted credential", () => {
    expect(mentorProfileCopy(true)).toEqual(FOUNDING_MENTOR_PROFILE_COPY);
  });

  it("requires a mentor statement only for Founding Mentors", () => {
    const identity = {
      username: "ada_builder",
      full_name: "Ada Builder",
      headline: "",
      bio: "",
      location: "",
      website: "",
      github_url: "",
      linkedin_url: "",
      expertise: "",
      mentor_statement: "",
      why_i_mentor: "",
    };

    expect(profileSchemaFor(false).safeParse(identity).success).toBe(true);
    expect(profileSchemaFor(true).safeParse(identity).success).toBe(false);
    expect(
      profileSchemaFor(true).safeParse({
        ...identity,
        mentor_statement: "I review early AI products for readiness.",
      }).success,
    ).toBe(true);
  });
});
