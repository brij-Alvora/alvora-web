"use client";

import { useEffect, useState } from "react";

import { analyze, type ProjectReading } from "@/components/home-next/analyze";
import { EXAMPLES } from "@/components/home-next/sample";

function Reading({
  name,
  reading,
}: {
  name: string;
  reading: ProjectReading;
}) {
  return (
    <div className="space-y-3 text-sm">
      <p className="font-medium">{name}</p>
      <p>
        <span className="text-muted-foreground">Project type · </span>
        {reading.type}
      </p>
      <p>
        <span className="text-muted-foreground">Validation areas · </span>
        {reading.areas.join(", ")}
      </p>
      <p>
        <span className="text-muted-foreground">Review mix · </span>
        {reading.builders} Builder reviews · {reading.mentors} Mentor{" "}
        {reading.mentors === 1 ? "review" : "reviews"}
      </p>
      <p>
        <span className="text-muted-foreground">Trust Anchor readiness · </span>
        <span className="font-medium text-primary">{reading.readiness}%</span>
      </p>
      <p className="text-xs text-muted-foreground">
        A preview estimate. The Trust Anchor is the review record, not this number.
      </p>
      <p>
        <span className="text-muted-foreground">Feedback categories · </span>
        {reading.categories.join(", ")}
      </p>
    </div>
  );
}

export function ProjectReader() {
  const [draft, setDraft] = useState("");
  const [reading, setReading] = useState<ProjectReading | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setReading(analyze(draft));
    }, 280);
    return () => window.clearTimeout(timer);
  }, [draft]);

  const apply = (value: string) => {
    setDraft(value);
    setReading(analyze(value));
  };

  return (
    <div className="mt-4 space-y-3">
      <label htmlFor="project-idea" className="text-sm font-medium">
        Describe your project
      </label>
      <textarea
        id="project-idea"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Describe your AI project..."
        rows={3}
        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => apply(example)}
          >
            {example}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {reading ? (
          <Reading name={draft.trim()} reading={reading} />
        ) : (
          <p className="text-sm text-muted-foreground">
            The same reading appears here for your project. Nothing is published.
          </p>
        )}
      </div>
    </div>
  );
}
