"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useForm, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { upsertProfileAction } from "@/lib/actions/profile";
import { formatExpertise } from "@/lib/mentors/expertise";
import {
  mentorProfileCopy,
  type MentorSectionVisibility,
} from "@/lib/profile/mentor-section";
import type { Profile } from "@/lib/supabase/types";
import {
  profileSchemaFor,
  type ProfileFormValues,
} from "@/lib/validations/profile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ProfileFormProps = {
  profile: Profile | null;
  mentorSection: MentorSectionVisibility;
  continueHref?: string;
  continueLabel?: string;
};

export function ProfileForm({
  profile,
  mentorSection,
  continueHref,
  continueLabel,
}: ProfileFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isFoundingMentor = profile?.is_founding_mentor === true;
  const schema = useMemo(
    () => profileSchemaFor(isFoundingMentor),
    [isFoundingMentor],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: profile?.username ?? "",
      full_name: profile?.full_name ?? "",
      headline: profile?.headline ?? "",
      bio: profile?.bio ?? "",
      location: profile?.location ?? "",
      website: profile?.website ?? "",
      github_url: profile?.github_url ?? "",
      linkedin_url: profile?.linkedin_url ?? "",
      expertise: formatExpertise(profile?.expertise),
      mentor_statement: profile?.mentor_statement ?? "",
      why_i_mentor: profile?.why_i_mentor ?? "",
    },
  });

  const includeMentorProfile = mentorSection !== "hidden";

  const onSubmit = (values: ProfileFormValues) => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await upsertProfileAction(values, { includeMentorProfile });
      if (result.error) setError(result.error);
      if (result.success) setSuccess(result.success);
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert variant="success">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Builder identity</CardTitle>
          <CardDescription>
            Name, headline, bio, location, and professional links. Complete this
            so you can publish work.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="full_name">Name</Label>
              <Input id="full_name" {...register("full_name")} />
              {errors.full_name && (
                <p className="text-sm text-destructive">
                  {errors.full_name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" {...register("username")} />
              {errors.username && (
                <p className="text-sm text-destructive">
                  {errors.username.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              placeholder="AI builder · Product engineer"
              {...register("headline")}
            />
            {errors.headline && (
              <p className="text-sm text-destructive">{errors.headline.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              placeholder="What you build, why you build it."
              {...register("bio")}
            />
            {errors.bio && (
              <p className="text-sm text-destructive">{errors.bio.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              placeholder="City, Country"
              {...register("location")}
            />
            {errors.location && (
              <p className="text-sm text-destructive">{errors.location.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                type="url"
                placeholder="https://"
                {...register("website")}
              />
              {errors.website && (
                <p className="text-sm text-destructive">{errors.website.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="github_url">GitHub URL</Label>
              <Input
                id="github_url"
                type="url"
                placeholder="https://github.com/you"
                {...register("github_url")}
              />
              {errors.github_url && (
                <p className="text-sm text-destructive">
                  {errors.github_url.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedin_url">LinkedIn URL</Label>
            <Input
              id="linkedin_url"
              type="url"
              placeholder="https://linkedin.com/in/you"
              {...register("linkedin_url")}
            />
            {errors.linkedin_url && (
              <p className="text-sm text-destructive">
                {errors.linkedin_url.message}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {includeMentorProfile ? (
        <MentorProfileSection
          expanded={mentorSection === "expanded"}
          isFoundingMentor={isFoundingMentor}
          register={register}
          errors={errors}
        />
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save profile"}
        </Button>
        {success && continueHref ? (
          <Button asChild variant="outline">
            <Link href={continueHref}>{continueLabel ?? "Continue"}</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function MentorProfileSection({
  expanded,
  isFoundingMentor,
  register,
  errors,
}: {
  expanded: boolean;
  isFoundingMentor: boolean;
  register: UseFormRegister<ProfileFormValues>;
  errors: FieldErrors<ProfileFormValues>;
}) {
  const title = "Mentor Profile";
  const description = mentorProfileCopy(isFoundingMentor);
  const descriptionBlock = (
    <div className="space-y-2 text-sm text-muted-foreground">
      {description.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );

  const fields = (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="mentor_statement">Mentor Statement</Label>
        <Textarea
          id="mentor_statement"
          placeholder="I help founders validate AI products before they scale the wrong thing."
          {...register("mentor_statement")}
        />
        <p className="text-xs text-muted-foreground">
          {isFoundingMentor
            ? "Required. One or two sentences on why a builder should request your review."
            : "Optional. What you are qualified to review."}
        </p>
        {errors.mentor_statement && (
          <p className="text-sm text-destructive">
            {errors.mentor_statement.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="why_i_mentor">Why I Mentor</Label>
        <Textarea
          id="why_i_mentor"
          placeholder="I mentor because early builders need a direct read on what is actually ready."
          {...register("why_i_mentor")}
        />
        <p className="text-xs text-muted-foreground">
          Optional. How you approach a review.
        </p>
        {errors.why_i_mentor && (
          <p className="text-sm text-destructive">{errors.why_i_mentor.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="expertise">Areas of Expertise</Label>
        <Input
          id="expertise"
          placeholder="Product, UX, AI agents"
          {...register("expertise")}
        />
        <p className="text-xs text-muted-foreground">
          {isFoundingMentor
            ? "Up to 8 areas you review, separated by commas. Shown on your public Founding Mentor profile."
            : "Optional. Up to 8 areas you review, separated by commas."}
        </p>
        {errors.expertise && (
          <p className="text-sm text-destructive">{errors.expertise.message}</p>
        )}
      </div>
    </div>
  );

  if (expanded) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {descriptionBlock}
        </CardHeader>
        <CardContent>{fields}</CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <details className="group">
        <summary className="cursor-pointer list-none px-6 py-6 marker:content-none [&::-webkit-details-marker]:hidden">
          <CardTitle>{title}</CardTitle>
          <div className="mt-1.5">{descriptionBlock}</div>
          <p className="mt-2 text-xs text-muted-foreground group-open:hidden">
            Optional. Open to add how you review.
          </p>
        </summary>
        <div className="px-6 pb-6">{fields}</div>
      </details>
    </Card>
  );
}
