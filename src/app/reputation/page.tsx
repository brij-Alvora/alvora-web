import { redirect } from "next/navigation";

import { FoundingMentorStatus } from "@/components/mentors/founding-mentor-status";
import { ReputationCard } from "@/components/reputation/reputation-card";
import { ReputationHistory } from "@/components/reputation/reputation-history";
import { getMentorContributionMap } from "@/lib/mentors/contributions";
import { getCurrentProfile } from "@/lib/profile/queries";
import { calculateReputation } from "@/lib/reputation/calculator";
import { memberStanding } from "@/lib/reputation/standing";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reputation · Alvora",
};

export default async function ReputationPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [reputation, profile] = await Promise.all([
    calculateReputation(user.id),
    getCurrentProfile(),
  ]);
  const contributions =
    profile?.is_founding_mentor === true
      ? (await getMentorContributionMap([profile])).get(profile.id) ?? null
      : null;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Reputation
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Points record contribution. Mentor recognition is granted. Founding
          Mentor Council is by invitation.
        </p>
      </div>
      {profile?.is_founding_mentor ? (
        <FoundingMentorStatus
          expertise={profile.expertise}
          mentorStatement={profile.mentor_statement}
          whyIMentor={profile.why_i_mentor}
          contributions={contributions}
        />
      ) : null}
      <ReputationCard
        totalPoints={reputation.total_points}
        standing={memberStanding({
          isFoundingMentor: profile?.is_founding_mentor === true,
          mentorStatus: profile?.mentor_status,
        })}
        recentEvent={reputation.events[0] ?? null}
      />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">History</h2>
        <ReputationHistory events={reputation.events} />
      </section>
    </div>
  );
}
