"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { assignValidationReviewerAction } from "@/lib/actions/admin";
import type { AssignableReviewer } from "@/lib/notifications/audience";
import { Button } from "@/components/ui/button";

type AssignReviewerFormProps = {
  requestId: string;
  reviewers: AssignableReviewer[];
  currentReviewerId: string | null;
  currentLabel: string | null;
};

export function AssignReviewerForm({
  requestId,
  reviewers,
  currentReviewerId,
  currentLabel,
}: AssignReviewerFormProps) {
  const router = useRouter();
  const [reviewerId, setReviewerId] = useState(currentReviewerId ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const canAssign = reviewers.some((reviewer) => reviewer.userId !== currentReviewerId);

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!reviewerId) return;
        setMessage(null);
        startTransition(async () => {
          const result = await assignValidationReviewerAction(
            requestId,
            reviewerId,
          );
          setMessage(result.error ?? result.success ?? null);
          if (!result.error) router.refresh();
        });
      }}
    >
      <div>
        <p className="text-sm font-medium">Assign reviewer</p>
        <p className="text-sm text-muted-foreground">
          {currentLabel
            ? `Currently assigned to ${currentLabel}.`
            : "No reviewer is assigned yet."}
        </p>
      </div>
      {reviewers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No founding mentors or reviewer-intent users are available to assign.
        </p>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor={`assign-${requestId}`}>
            Reviewer
          </label>
          <select
            id={`assign-${requestId}`}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={reviewerId}
            onChange={(event) => setReviewerId(event.target.value)}
            disabled={isPending}
          >
            <option value="">Select a reviewer</option>
            {reviewers.map((reviewer) => (
              <option key={reviewer.userId} value={reviewer.userId}>
                {reviewer.label}
                {reviewer.kind === "mentor" ? " · Founding Mentor" : ""}
              </option>
            ))}
          </select>
          <Button
            type="submit"
            size="sm"
            disabled={
              isPending ||
              !reviewerId ||
              reviewerId === currentReviewerId ||
              !canAssign
            }
          >
            Assign
          </Button>
        </div>
      )}
      {message ? (
        <p className="text-sm text-muted-foreground">{message}</p>
      ) : null}
    </form>
  );
}
