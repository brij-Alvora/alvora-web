import type { ReactNode } from "react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import {
  TRUST_ANCHOR_DISCLAIMER,
  TRUST_ANCHOR_EXPLANATION,
} from "@/lib/content/beta-guidance";
import { formatMarketplaceDate } from "@/lib/discover/format";
import type { TrustAnchor } from "@/lib/trust-anchor/build";

export function TrustAnchorCard({ anchor }: { anchor: TrustAnchor }) {
  return (
    <Card id="trust-anchor" className="scroll-mt-20 shadow-sm">
      <CardContent className="space-y-5 p-5 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">Trust Anchor</h2>
          {anchor.reviewedOn ? (
            <p className="text-sm text-muted-foreground">{anchor.reviewedOn}</p>
          ) : null}
        </div>

        <div className="space-y-2 text-sm leading-6 text-muted-foreground">
          <p>{TRUST_ANCHOR_EXPLANATION}</p>
          <p>{TRUST_ANCHOR_DISCLAIMER}</p>
        </div>

        <AnchorBlock label="Reviewed">
          <p>{anchor.scope}</p>
        </AnchorBlock>

        <AnchorBlock label="Validation Evidence">
          <p>{anchor.evidence}</p>
        </AnchorBlock>

        <AnchorBlock label="Synthesis">
          <StatementGroup
            label="Validated"
            lines={anchor.validated.lines}
            extra={anchor.validated.extra}
            empty="No strength has been repeated within a review source."
          />
          <StatementGroup
            label="Collective suggestions"
            lines={anchor.suggestions.lines}
            extra={anchor.suggestions.extra}
            empty="No recommendation has been repeated within a review source."
          />
        </AnchorBlock>

        <AnchorBlock label="Confidence">
          <p>{anchor.confidence}</p>
        </AnchorBlock>

        <AnchorBlock label="Trust Anchor Outcome">
          <p className="font-medium">{anchor.outcome}</p>
        </AnchorBlock>

        <p className="text-sm text-muted-foreground">
          Independent review of this scope.{" "}
          <a href="#trust-anchor-reviews" className="underline">
            Read the reviews
          </a>
          .
        </p>

        <ul id="trust-anchor-reviews" className="scroll-mt-20 space-y-4 border-t border-border pt-4">
          {anchor.reviews.map((review) => (
            <li key={review.id} className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {review.authorLabel ??
                  (review.source === "mentor" ? "Mentor" : "Builder")}
                {review.reviewerUsername ? (
                  <>
                    {" · "}
                    <Link
                      href={`/u/${review.reviewerUsername}`}
                      className="text-foreground hover:underline"
                    >
                      {review.reviewerName ?? `@${review.reviewerUsername}`}
                    </Link>
                  </>
                ) : review.reviewerName ? (
                  ` · ${review.reviewerName}`
                ) : null}
                {` · ${review.rating}/5`}
                {review.createdAt
                  ? ` · ${formatMarketplaceDate(review.createdAt)}`
                  : ""}
              </p>
              <ReviewField label="Works well" value={review.whatWorksWell} />
              <ReviewField label="Improve" value={review.improvementAreas} />
              <ReviewField label="Recommend" value={review.recommendations} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function AnchorBlock({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-1">
      <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
      <div className="space-y-2 text-sm leading-6 text-foreground">{children}</div>
    </section>
  );
}

function StatementGroup({
  label,
  lines,
  extra,
  empty,
}: {
  label: string;
  lines: string[];
  extra: number;
  empty: string;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      {lines.length === 0 ? <p>{empty}</p> : null}
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {extra > 0 ? (
        <p className="text-muted-foreground">
          + {extra} in the reviews
        </p>
      ) : null}
    </div>
  );
}

function ReviewField({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="whitespace-pre-wrap text-sm leading-6">{value}</p>
    </div>
  );
}
