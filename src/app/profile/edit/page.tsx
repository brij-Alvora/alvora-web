import { redirect } from "next/navigation";

import { UnavailableItemBanner } from "@/components/notifications/unavailable-item-banner";
import { MentorAuthority } from "@/components/mentors/mentor-authority";
import { AvatarUploader } from "@/components/profile/avatar-uploader";
import { ProfileForm } from "@/components/profile/profile-form";
import { continueAfterProfile } from "@/lib/onboarding/flywheel";
import { readFlywheelIntent } from "@/lib/onboarding/progress";
import { mentorSectionVisibility } from "@/lib/profile/mentor-section";
import { hasProfileValue } from "@/lib/profile/presentation";
import { getCurrentProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Edit profile · Alvora",
};

type PageProps = {
  searchParams: Promise<{ unavailable?: string }>;
};

export default async function EditProfilePage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { unavailable } = await searchParams;
  const profile = await getCurrentProfile();
  const intent = await readFlywheelIntent(
    profile?.is_founding_mentor ? "reviewer" : undefined,
  );
  const continueHref = continueAfterProfile(
    profile?.is_founding_mentor ? "reviewer" : intent,
  );
  const mentorSection = mentorSectionVisibility({
    isFoundingMentor: profile?.is_founding_mentor === true,
    intent: profile?.is_founding_mentor ? "reviewer" : intent,
  });
  const displayName = hasProfileValue(profile?.full_name)
    ? profile.full_name
    : hasProfileValue(profile?.username)
      ? profile.username
      : (user.email?.split("@")[0] ?? "Builder");

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl tracking-tight">
          {profile ? "Edit profile" : "Create profile"}
        </h1>
        <p className="text-muted-foreground">
          Complete your public identity so you can publish work.
        </p>
        <UnavailableItemBanner show={unavailable === "1"} />
        {profile?.is_founding_mentor ? (
          <MentorAuthority
            expertise={profile.expertise}
            mentorStatement={profile.mentor_statement}
            whyIMentor={profile.why_i_mentor}
            credentialFirst
            showQualified
            showWhyIMentor
          />
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Photo</CardTitle>
          <CardDescription>
            Upload a square image. It appears on your dashboard and public
            profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUploader profile={profile} displayName={displayName} />
        </CardContent>
      </Card>

      <ProfileForm
        profile={profile}
        mentorSection={mentorSection}
        continueHref={continueHref}
        continueLabel={
          continueHref === "/validations"
            ? "Reviews waiting for validation"
            : "Publish a project"
        }
      />
    </div>
  );
}
