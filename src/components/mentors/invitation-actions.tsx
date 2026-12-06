"use client";

import Link from "next/link";

import { trackAcquisitionEventAction } from "@/lib/actions/acquisition";
import { trackBrowserEvent } from "@/lib/analytics/client";
import { Button } from "@/components/ui/button";

const APPROVAL_COPY =
  "A Founding Mentor Council seat is granted by invitation. It is stewardship of the review standard. Completing a profile does not add the seat, and a Mentor grant does not include it.";

function trackContinue() {
  trackBrowserEvent("invited_mentor_continue_clicked", {
    page_path: "/founding-mentors",
  });
  void trackAcquisitionEventAction({
    eventName: "invited_mentor_continue_clicked",
    path: "/founding-mentors",
    referrer: typeof document !== "undefined" ? document.referrer : undefined,
    search: typeof window !== "undefined" ? window.location.search : undefined,
    mentorIntent: true,
  });
}

export function InvitationActions({
  isMentor,
  isSignedIn,
}: {
  isMentor: boolean;
  isSignedIn: boolean;
}) {
  if (isMentor) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Your Founding Mentor Council seat is already granted for Beta Cohort 2026.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="lg">
            <Link href="/validations">Reviews waiting for validation</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/profile/edit">Complete your mentor profile</Link>
          </Button>
        </div>
      </div>
    );
  }

  const href = isSignedIn
    ? "/profile/edit"
    : "/register?intent=reviewer&next=/profile/edit";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button asChild size="lg" variant="outline">
          <Link href="#council-stewardship">Learn About Council Stewardship</Link>
        </Button>
        <Button asChild size="lg">
          <Link href={href} onClick={trackContinue}>
            Continue with your invitation
          </Link>
        </Button>
      </div>
      <p className="max-w-md text-sm leading-6 text-muted-foreground">
        {APPROVAL_COPY}
      </p>
      {isSignedIn ? (
        <p className="max-w-md text-sm leading-6 text-muted-foreground">
          Finish your profile next. Completing it does not add the council seat.
        </p>
      ) : (
        <p className="max-w-md text-sm leading-6 text-muted-foreground">
          <Link
            href="/login?intent=reviewer&next=/profile/edit"
            className="font-medium text-foreground hover:underline"
            onClick={trackContinue}
          >
            Sign in
          </Link>{" "}
          if you already have an account, then complete your profile. The
          council seat follows the grant.
        </p>
      )}
    </div>
  );
}
