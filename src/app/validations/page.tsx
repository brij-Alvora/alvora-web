import Link from "next/link";
import { redirect } from "next/navigation";

import { UnavailableItemBanner } from "@/components/notifications/unavailable-item-banner";
import { ValidationRequestList } from "@/components/validation/validation-request-list";
import { rememberReviewerIntent } from "@/lib/notifications/audience";
import { readFlywheelIntent } from "@/lib/onboarding/progress";
import { getCurrentProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import { REVIEWER_EMPTY_QUEUE_COPY } from "@/lib/validation/beta-launch";
import {
  getMyValidationRequests,
  getReviewableValidationRequests,
  getValidationRequestsOnMyProjects,
} from "@/lib/validation/queries";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Validation Center · Alvora",
};

type PageProps = {
  searchParams: Promise<{ unavailable?: string }>;
};

export default async function ValidationCenterPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { unavailable } = await searchParams;

  const [mine, incoming, reviewable, profile] = await Promise.all([
    getMyValidationRequests(),
    getValidationRequestsOnMyProjects(),
    getReviewableValidationRequests(),
    getCurrentProfile(),
  ]);
  const intent = await readFlywheelIntent(
    profile?.is_founding_mentor ? "reviewer" : undefined,
  );
  const reviewerFirst =
    profile?.is_founding_mentor === true || intent === "reviewer";
  if (reviewerFirst) {
    await rememberReviewerIntent(user.id);
  }

  const incomingOnly = incoming.filter(
    (request) => request.requested_by !== user.id,
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Validation Center
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Builders request validation here. Reviews waiting for validation
            are where a Builder or Mentor writes a review.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {reviewerFirst ? (
            <>
              <Button asChild>
                <Link href="#open-for-review">Reviews waiting</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/validations/new">New request</Link>
              </Button>
            </>
          ) : (
            <Button asChild>
              <Link href="/validations/new">New request</Link>
            </Button>
          )}
        </div>
      </div>

      <UnavailableItemBanner show={unavailable === "1"} />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">My requests</h2>
        <ValidationRequestList
          requests={mine}
          emptyLabel="You have not requested validation yet."
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Requests on my projects
        </h2>
        <ValidationRequestList
          requests={incomingOnly}
          emptyLabel="No incoming validation requests on your projects."
        />
      </section>

      <section id="open-for-review" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Reviews waiting for validation
        </h2>
        <p className="text-sm text-muted-foreground">
          Validation requests that still need a written review.
        </p>
        <ValidationRequestList
          requests={reviewable}
          emptyLabel={
            reviewerFirst ? (
              <>
                {REVIEWER_EMPTY_QUEUE_COPY.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </>
            ) : (
              "No open validation requests to review right now. When a builder requests validation, it appears here."
            )
          }
        />
      </section>
    </div>
  );
}
