"use server";

import { revalidatePath } from "next/cache";

import { toUserSafeError } from "@/lib/errors/user-safe";
import { mapProfile } from "@/lib/profile/map-profile";
import { isMentorProfileComplete } from "@/lib/analytics/events";
import { persistAcquisitionEvent } from "@/lib/analytics/persist";
import { awardProfileCompletedIfEligible } from "@/lib/reputation/award";
import {
  getCurrentProfile as queryCurrentProfile,
  getProfileByUsername as queryProfileByUsername,
} from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/supabase/types";
import { stripPrivilegedProfileFields } from "@/lib/security/profile-privileges";
import {
  normalizeProfileValues,
  profileSchemaFor,
  type ProfileFormValues,
} from "@/lib/validations/profile";

export type ProfileActionResult = {
  error?: string;
  success?: string;
  profile?: Profile;
};

export async function getCurrentProfile(): Promise<Profile | null> {
  return queryCurrentProfile();
}

export async function getProfileByUsername(
  username: string,
): Promise<Profile | null> {
  return queryProfileByUsername(username);
}

export async function upsertProfileAction(
  input: ProfileFormValues,
  options?: { includeMentorProfile?: boolean },
): Promise<ProfileActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to update your profile" };
  }

  const existing = await queryCurrentProfile();
  const parsed = profileSchemaFor(existing?.is_founding_mentor === true).safeParse(
    input,
  );
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const normalized = normalizeProfileValues(parsed.data);
  if ("error" in normalized) return { error: normalized.error };

  const { data: taken } = await supabase
    .from("profiles")
    .select("id, user_id")
    .eq("username", normalized.username)
    .maybeSingle();

  if (
    taken &&
    taken.id !== existing?.id &&
    taken.user_id !== user.id &&
    taken.id !== user.id
  ) {
    return { error: "That username is already taken" };
  }

  const includeMentorProfile =
    existing?.is_founding_mentor === true || options?.includeMentorProfile === true;

  const payload = stripPrivilegedProfileFields({
    username: normalized.username,
    full_name: normalized.full_name,
    headline: normalized.headline,
    bio: normalized.bio,
    location: normalized.location,
    website: normalized.website,
    github_url: normalized.github_url,
    linkedin_url: normalized.linkedin_url,
    updated_at: new Date().toISOString(),
    ...(includeMentorProfile
      ? {
          expertise: normalized.expertise,
          mentor_statement: normalized.mentor_statement,
          why_i_mentor: normalized.why_i_mentor,
        }
      : {}),
  });

  let saved: Record<string, unknown> | null = null;
  let errorMessage: string | undefined;

  if (existing) {
    const { data, error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", existing.id)
      .select("*")
      .single();

    saved = (data ?? null) as Record<string, unknown> | null;
    errorMessage = error?.message;
  } else {
    const { data, error } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        user_id: user.id,
        ...payload,
      })
      .select("*")
      .single();

    saved = (data ?? null) as Record<string, unknown> | null;
    errorMessage = error?.message;
  }

  if (errorMessage || !saved) {
    return { error: toUserSafeError(errorMessage, "Could not save profile") };
  }

  const profile = mapProfile(saved);
  if (!profile) {
    return { error: "Profile saved but could not be read back" };
  }

  await awardProfileCompletedIfEligible(user.id, profile);
  if (isMentorProfileComplete(profile)) {
    await persistAcquisitionEvent({
      eventName: "profile_completed",
      path: "/profile/edit",
      userId: user.id,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/profile/edit");
  revalidatePath("/discover");
  revalidatePath(`/u/${profile.username}`);
  if (existing?.username && existing.username !== profile.username) {
    revalidatePath(`/u/${existing.username}`);
  }

  return { success: "Profile saved", profile };
}
