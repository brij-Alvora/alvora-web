import Link from "next/link";

import {
  REPUTATION_EVENT_LABELS,
  isReputationEventType,
} from "@/lib/reputation/rules";
import type { ReputationEvent } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type ReputationCardProps = {
  totalPoints: number;
  standing: string;
  recentEvent?: ReputationEvent | null;
  showHistoryLink?: boolean;
};

function eventLabel(event: ReputationEvent) {
  return isReputationEventType(event.event_type)
    ? REPUTATION_EVENT_LABELS[event.event_type]
    : event.event_type;
}

export function ReputationCard({
  totalPoints,
  standing,
  recentEvent = null,
  showHistoryLink = false,
}: ReputationCardProps) {
  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Reputation
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {standing}
            </p>
            <p className="text-sm text-muted-foreground">
              {totalPoints} {totalPoints === 1 ? "point" : "points"} from
              contribution
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            {standing}
          </span>
        </div>

        <p className="text-sm leading-6 text-muted-foreground">
          Points record contribution. Mentor recognition is granted. Founding
          Mentor Council is by invitation.
        </p>

        {recentEvent ? (
          <p className="text-sm text-muted-foreground">
            Recent:{" "}
            <span className="font-medium text-foreground">
              +{recentEvent.points} {eventLabel(recentEvent)}
            </span>
          </p>
        ) : null}

        {showHistoryLink ? (
          <Button asChild variant="outline" size="sm">
            <Link href="/reputation">View history</Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
