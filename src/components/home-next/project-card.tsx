import { analyze } from "@/components/home-next/analyze";
import {
  DOUBT,
  MENTOR_NOTES,
  PROJECT_LINE,
  PROJECT_NAME,
  RAIL,
  RECOMMENDATIONS,
  REVIEWS,
  SCORE,
} from "@/components/home-next/sample";
import { cn } from "@/lib/utils";

const reading = analyze(PROJECT_NAME);

export function railIndex(stage: string) {
  if (stage === "requested") return 1;
  if (stage === "reviews") return 2;
  if (stage === "mentor") return 3;
  if (stage === "recommendations" || stage === "improved") return 4;
  if (
    stage === "anchor" ||
    stage === "proof" ||
    stage === "recognition" ||
    stage === "join"
  ) {
    return 5;
  }
  return 0;
}

export function stageLabel(stage: string) {
  if (stage === "understood") return "Evaluation ready";
  if (stage === "yours") return "Your project, same path";
  if (stage === "requested") return "Validation requested";
  if (stage === "reviews") return "Seems ready";
  if (stage === "mentor") return "Mentor feedback added";
  if (stage === "recommendations") return "Recommendations ready";
  if (stage === "improved") return "Recommendations applied";
  if (stage === "anchor" || stage === "proof" || stage === "recognition" || stage === "join") {
    return "Trust Anchor generated";
  }
  return "Published";
}

export function ScoreChange() {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-lg border border-border px-3 py-2">
        <p className="text-xs text-muted-foreground">Before</p>
        <p className="font-medium">{SCORE.before}</p>
      </div>
      <div className="rounded-lg border border-primary/40 bg-accent px-3 py-2 text-accent-foreground">
        <p className="text-xs">After</p>
        <p className="font-medium">{SCORE.after}</p>
        <ul className="mt-2 space-y-0.5 text-xs">
          {SCORE.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ProjectCard({ stage }: { stage: string }) {
  const active = railIndex(stage);
  const anchored = active === 5;

  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-5 shadow-sm",
        anchored ? "border-primary bg-accent/50 shadow-md" : "border-border",
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Following one project
      </p>
      <p className="mt-2 text-lg font-medium tracking-tight">{PROJECT_NAME}</p>
      <p className="mt-1 text-sm text-muted-foreground">{PROJECT_LINE}</p>
      <p className="mt-4 text-sm font-medium text-primary" aria-live="polite">
        {stageLabel(stage)}
      </p>

      <div className="mt-4 text-sm leading-6">
        {stage === "alive" ? (
          <p>A reviewer can open the fit summary and judge it.</p>
        ) : null}
        {stage === "yours" ? (
          <p>Your project would be read this way, then challenged before anyone calls it ready.</p>
        ) : null}
        {stage === "understood" && reading ? (
          <ul className="space-y-1">
            <li>{reading.type}</li>
            <li>{reading.areas.join(" · ")}</li>
            <li>
              {reading.builders} Builder reviews · {reading.mentors} Mentor reviews
            </li>
            <li>Readiness {reading.readiness}%</li>
            <li>{reading.categories.join(" · ")}</li>
          </ul>
        ) : null}
        {stage === "requested" ? (
          <ul className="space-y-1">
            <li>3 Builder reviews requested</li>
            <li>2 Mentor reviews requested</li>
            <li>Would a hiring manager trust this assessment?</li>
          </ul>
        ) : null}
        {stage === "reviews" ? (
          <div className="space-y-2">
            {REVIEWS.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="font-medium text-primary">{DOUBT}</p>
          </div>
        ) : null}
        {stage === "mentor" ? (
          <ul className="space-y-2">
            {MENTOR_NOTES.map((line) => (
              <li key={line} className="rounded-lg bg-accent px-3 py-2 text-accent-foreground">
                {line}
              </li>
            ))}
          </ul>
        ) : null}
        {stage === "recommendations" ? (
          <ul className="space-y-1">
            {RECOMMENDATIONS.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        {stage === "improved" ? <ScoreChange /> : null}
        {anchored ? (
          <div className="space-y-2">
            <p>
              <span className="text-muted-foreground">Reviewed · </span>
              Would a hiring manager trust this assessment?
            </p>
            <p>
              <span className="text-muted-foreground">Evidence · </span>
              2 mentor reviews · 3 builder reviews
            </p>
            <p>
              <span className="text-muted-foreground">Confidence · </span>
              Forming
            </p>
            <p className="text-base font-semibold tracking-tight">Suitable for pilot feedback</p>
            <p>
              Documented evidence you can show outside Alvora: independently reviewed,
              challenged, improved, and validated.
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-4">
        <ol className="flex gap-1" aria-label="Project progress">
          {RAIL.map((item, index) => (
            <li key={item} className="flex-1" aria-current={index === active ? "step" : undefined}>
              <span
                className={cn(
                  "block h-1.5 rounded-full",
                  index <= active ? "bg-primary" : "bg-muted",
                  index === active && "h-2",
                )}
              />
              <span className="sr-only">{item}</span>
            </li>
          ))}
        </ol>
        {RAIL[active] === stageLabel(stage) ? null : (
          <p className="mt-2 text-xs font-medium text-primary">{RAIL[active]}</p>
        )}
      </div>
    </div>
  );
}
