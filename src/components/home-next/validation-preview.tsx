"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const CHIPS = [
  "AI Agent",
  "RAG Application",
  "Workflow Automation",
  "GPT Tool",
  "AI SaaS",
] as const;

const PHASES = [
  "Analyzing…",
  "Identifying validation dimensions…",
  "Preparing review path…",
] as const;

type Reading = {
  type: string;
  areas: string[];
  builders: number;
  mentors: number;
  readiness: number;
  questions: string[];
};

function detect(raw: string): Reading | null {
  const value = raw.trim().toLowerCase();
  if (value.length < 3) return null;

  if (/resume|recruitment|candidate|hiring|\bcv\b/.test(value)) {
    return {
      type: "AI Hiring Assistant",
      areas: ["Explainability", "Bias Detection", "Ranking Logic", "Trust", "Accuracy"],
      builders: 3,
      mentors: 2,
      readiness: 74,
      questions: [
        "Can users understand why candidates are ranked?",
        "Could recommendation bias influence decisions?",
        "Would a hiring manager trust these outputs?",
      ],
    };
  }

  if (/rag|knowledge|retrieval|documents|search/.test(value)) {
    return {
      type: "RAG Application",
      areas: [
        "Retrieval Accuracy",
        "Source Traceability",
        "Hallucination Risk",
        "Response Quality",
        "Trustworthiness",
      ],
      builders: 3,
      mentors: 2,
      readiness: 76,
      questions: [
        "Do answers stay tied to sources a person can check?",
        "Where could the system invent a fact?",
        "Would someone trust an answer without opening the source?",
      ],
    };
  }

  if (/gpt|prompt|generator|writer|content/.test(value)) {
    return {
      type: "GPT Tool",
      areas: ["Output Quality", "Prompt Design", "Reliability", "Usefulness", "Consistency"],
      builders: 3,
      mentors: 2,
      readiness: 71,
      questions: [
        "Is the output good enough to use?",
        "Does the prompt produce the same kind of result twice?",
        "Would someone rely on this without editing it?",
      ],
    };
  }

  if (/agent|assistant|copilot|automation|workflow/.test(value)) {
    return {
      type: "AI Agent",
      areas: ["Goal Completion", "Reliability", "Task Accuracy", "User Experience", "Business Value"],
      builders: 3,
      mentors: 2,
      readiness: 73,
      questions: [
        "Does the agent finish the task it was given?",
        "What happens when a step fails?",
        "Would a user trust it to act again?",
      ],
    };
  }

  return {
    type: /saas/.test(value) ? "AI SaaS" : "AI Project",
    areas: ["Usability", "Reliability", "Business Value", "Trust", "Documentation"],
    builders: 3,
    mentors: 1,
    readiness: 68,
    questions: [
      "Can a new person complete the job?",
      "Does it keep working the next time?",
      "Is there enough written down for someone else to judge it?",
    ],
  };
}

export function ValidationPreview({ publishHref }: { publishHref: string }) {
  const [draft, setDraft] = useState("");
  const [phaseIndex, setPhaseIndex] = useState<number | null>(null);
  const [result, setResult] = useState<Reading | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const run = (value: string) => {
    clearTimers();
    const reading = detect(value);
    setDraft(value);
    if (!reading) {
      setPhaseIndex(null);
      setResult(null);
      setHint("Add a short description to preview a validation.");
      return;
    }
    setHint(null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPhaseIndex(null);
      setResult(reading);
      return;
    }
    setResult(null);
    PHASES.forEach((_, index) => {
      timers.current.push(window.setTimeout(() => setPhaseIndex(index), index * 450));
    });
    timers.current.push(
      window.setTimeout(() => {
        setPhaseIndex(null);
        setResult(reading);
      }, 1400),
    );
  };

  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium">Try Validation Preview</p>
          {result ? <p className="text-xs text-primary">Reading ready</p> : null}
        </div>
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            run(draft);
          }}
        >
          <label htmlFor="validation-preview" className="sr-only">
            Describe your AI project
          </label>
          <textarea
            id="validation-preview"
            value={draft}
            rows={result ? 1 : 2}
            placeholder="AI Resume Analyzer that ranks candidates based on skills and experience"
            onChange={(event) => setDraft(event.target.value)}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="flex flex-wrap gap-1.5">
            {CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => run(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
          <Button type="submit" size={result ? "sm" : "default"} variant={result ? "outline" : "default"} disabled={phaseIndex !== null}>
            {result ? "Update preview" : "Preview Validation"}
          </Button>
          {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
        </form>

        <div aria-live="polite">
          {phaseIndex !== null ? (
            <ol className="space-y-1 text-sm">
              {PHASES.map((step, index) => (
                <li
                  key={step}
                  className={
                    index < phaseIndex
                      ? "text-foreground"
                      : index === phaseIndex
                        ? "font-medium text-primary"
                        : "text-muted-foreground"
                  }
                >
                  {index < phaseIndex ? "✓ " : index === phaseIndex ? "→ " : ""}
                  {step}
                </li>
              ))}
            </ol>
          ) : null}
          {result ? (
            <div className="space-y-3 border-t border-border pt-4 text-sm">
              <div className="preview-in flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Project type</p>
                  <p className="text-lg font-medium tracking-tight">{result.type}</p>
                </div>
                <p className="text-2xl font-semibold tracking-tight text-primary">{result.readiness}%</p>
              </div>
              <div className="preview-in h-1.5 overflow-hidden rounded-full bg-muted" style={{ animationDelay: "80ms" }}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${result.readiness}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">
                Preview estimate only. Actual Trust Anchors are based on completed reviews.
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {result.areas.map((area, index) => (
                  <li
                    key={area}
                    className="preview-in rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"
                    style={{ animationDelay: `${120 + index * 60}ms` }}
                  >
                    {area}
                  </li>
                ))}
              </ul>
              <p className="preview-in text-muted-foreground" style={{ animationDelay: "420ms" }}>
                {result.builders} Builder reviews · {result.mentors} Mentor{" "}
                {result.mentors === 1 ? "review" : "reviews"}
              </p>
              <ul className="preview-in space-y-1 text-muted-foreground" style={{ animationDelay: "500ms" }}>
                {result.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
              <div className="preview-in space-y-3 pt-1" style={{ animationDelay: "600ms" }}>
                <p>This is how your project begins its path to a Trust Anchor.</p>
                <Button asChild>
                  <Link href={publishHref}>Submit For Validation →</Link>
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
