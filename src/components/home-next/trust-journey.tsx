"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { analyze } from "@/components/home-next/analyze";
import { ProjectCard, ScoreChange, stageLabel } from "@/components/home-next/project-card";
import { ProjectReader } from "@/components/home-next/project-reader";
import { ValidationPreview } from "@/components/home-next/validation-preview";
import { Reveal } from "@/components/home-next/reveal";
import {
  ACTIVITY,
  DOUBT,
  MENTOR_NOTES,
  PROJECT_NAME,
  PULSE,
  RECOGNITION,
  RECOMMENDATIONS,
  REVIEWS,
  VOICES,
} from "@/components/home-next/sample";
import { Button } from "@/components/ui/button";

const STAGES = [
  "alive",
  "understood",
  "yours",
  "requested",
  "reviews",
  "mentor",
  "recommendations",
  "improved",
  "anchor",
  "proof",
  "recognition",
  "join",
] as const;

const example = analyze(PROJECT_NAME);

function ActivityFeed() {
  const [start, setStart] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || paused) return;
    const timer = window.setInterval(() => {
      setStart((current) => (current + 1) % ACTIVITY.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused]);

  const visible = [0, 1, 2, 3].map(
    (offset) => ACTIVITY[(start + offset) % ACTIVITY.length],
  );

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          className="rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Play activity" : "Pause activity"}
        </button>
      </div>
      <ul className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PULSE.map((item) => (
          <li key={item.label} className="rounded-lg border border-border bg-card px-2.5 py-2">
            <p className="text-lg font-medium leading-none text-primary">{item.value}</p>
            <p className="mt-1 text-xs leading-4 text-muted-foreground">{item.label}</p>
          </li>
        ))}
      </ul>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {visible.map((item) => (
          <li key={`${item.name}-${item.event}`} className="flex items-start justify-between gap-3 px-3 py-2">
            <div>
              <p className="text-xs font-medium text-primary">{item.kind}</p>
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-sm text-muted-foreground">{item.event}</p>
            </div>
            <p className="shrink-0 text-xs text-muted-foreground">{item.when}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        Sample activity. Live events replace it as reviews are published.
      </p>
    </div>
  );
}

function Beat({
  id,
  title,
  next,
  mark = "step",
  last = false,
  children,
}: {
  id: string;
  title: string;
  next?: string;
  mark?: "step" | "turn" | "peak";
  last?: boolean;
  children: ReactNode;
}) {
  const peak = mark === "peak";
  const turn = mark === "turn";

  return (
    <Reveal>
      <article id={id} className="relative scroll-mt-24 py-4 pl-8">
        {last ? null : (
          <span aria-hidden className="absolute bottom-0 left-[5px] top-6 w-px bg-primary/35" />
        )}
        <span
          aria-hidden
          className={
            peak
              ? "absolute left-[-3px] top-5 size-4 rounded-full bg-primary ring-4 ring-accent"
              : turn
                ? "absolute left-0 top-[22px] size-3 rounded-full bg-primary"
                : "absolute left-px top-[22px] size-2.5 rounded-full border-2 border-primary bg-background"
          }
        />
        <h2
          className={
            peak
              ? "font-display text-3xl tracking-tight sm:text-4xl"
              : turn
                ? "font-display text-2xl tracking-tight"
                : "font-display text-xl tracking-tight"
          }
        >
          {title}
        </h2>
        <div className={peak ? "mt-3 max-w-xl rounded-xl border border-primary/30 bg-accent/70 p-4" : "mt-2 max-w-xl"}>
          {children}
        </div>
        {next ? <p className="mt-3 text-sm font-medium text-primary">{next}</p> : null}
      </article>
    </Reveal>
  );
}

export function TrustJourney({ publishHref }: { publishHref: string }) {
  const [stage, setStage] = useState<string>("alive");
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      setPinned(window.scrollY > 320);
      const mark = window.innerHeight * 0.38;
      let current: string = STAGES[0];
      for (const id of STAGES) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= mark) current = id;
      }
      setStage(current);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="home-next">
      {pinned ? (
        <div className="fixed inset-x-0 top-14 z-30 border-b border-border/70 bg-background/95 px-4 py-2 backdrop-blur-md lg:hidden">
          <p className="text-sm font-medium">{PROJECT_NAME}</p>
          <p className="text-xs text-primary">{stageLabel(stage)}</p>
        </div>
      ) : null}

      <section className="mx-auto grid w-full max-w-5xl items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-10">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            Publish AI Work.
            <span className="block">Get Independent Validation.</span>
            <span className="block">Build Trust.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            See how Alvora would evaluate your AI project before you submit it.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href={publishHref}>Submit Your Project</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/discover">Explore Projects</Link>
            </Button>
          </div>
        </div>
        <ValidationPreview publishHref={publishHref} />
      </section>

      <div className="mx-auto grid w-full max-w-5xl lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
        <div className="px-4 sm:px-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:px-6">
          <div className="pt-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:py-6">
            <ProjectCard stage={stage} />
          </div>
        </div>

        <div className="px-4 pb-8 sm:px-6 lg:col-start-2 lg:pr-6">
          <p className="py-2 pl-8 text-sm leading-6 text-muted-foreground">
            That preview is the start. This {PROJECT_NAME} shows the rest of the path.
          </p>
          <Beat
            id="alive"
            title="Can this be validated?"
            next="Alvora reads the project before it asks anyone to review it."
          >
            <ActivityFeed />
          </Beat>

          <Beat
            id="understood"
            title="Here is how Alvora evaluates it."
            next="Now imagine that reading on your project."
          >
            {example ? (
              <div className="space-y-2 text-sm leading-6 lg:hidden">
                <p>{example.type}</p>
                <p>{example.areas.join(" · ")}</p>
                <p>
                  {example.builders} Builder reviews · {example.mentors} Mentor reviews
                </p>
                <p>Readiness {example.readiness}%</p>
                <p>{example.categories.join(" · ")}</p>
              </div>
            ) : null}
            <p className="text-sm leading-6 text-muted-foreground">
              Same reading for a project like yours. Agents, RAG systems, workflows,
              automations, SaaS, MCP tools, research, experiments, and internal tools.
            </p>
            <ProjectReader />
          </Beat>

          <Beat
            id="yours"
            title="Imagine submitting your project."
            next="Here is what would happen next."
          >
            <p className="text-sm leading-6 text-muted-foreground">
              You have built something, and you are not sure it is good. The
              Resume Analyzer is only the example. Your project would take this
              same path.
            </p>
          </Beat>

          <Beat
            id="requested"
            title="Your validation is requested."
            next="Then someone other than a friend answers."
          >
            <div className="space-y-1 text-sm">
              <p>3 Builder reviews requested</p>
              <p>2 Mentor reviews requested</p>
              <p>Would a hiring manager trust this assessment?</p>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Reviewers get one question about your published project.
            </p>
          </Beat>

          <Beat
            id="reviews"
            mark="turn"
            title="It seems ready."
            next="The review begins."
          >
            <p className="text-sm">{REVIEWS[0]}</p>
            <p className="mt-2 text-sm font-medium text-primary">{DOUBT}</p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Maybe your project has a blind spot too.
            </p>
            <ul className="mt-4 space-y-2">
              {VOICES.map((voice) => (
                <li key={voice.who} className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">{voice.who}</span>
                  <span className="text-right font-medium">{voice.line}</span>
                </li>
              ))}
            </ul>
          </Beat>

          <Beat
            id="mentor"
            mark="turn"
            title="A Mentor challenges the result."
            next="That challenge becomes a change you can make."
          >
            <ul className="space-y-2">
              {MENTOR_NOTES.map((line) => (
                <li key={line} className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              This is the feedback you would want before you call it ready.
            </p>
          </Beat>

          <Beat
            id="recommendations"
            title="The recommendation is specific."
            next="You change the work before the record is written."
          >
            <ul className="space-y-1 text-sm">
              {RECOMMENDATIONS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Beat>

          <Beat
            id="improved"
            mark="turn"
            title="You apply the change."
            next="Only then does a Trust Anchor exist."
          >
            <div className="text-sm">
              <ScoreChange />
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The score stays 84. The reason for it is now visible.
            </p>
          </Beat>

          <Beat id="anchor" mark="peak" title="The Trust Anchor is the proof.">
            <div className="space-y-2 text-sm">
              <p>Reviewed · Would a hiring manager trust this assessment?</p>
              <p>Evidence · 2 mentor reviews · 3 builder reviews</p>
              <p>Confidence · Forming</p>
              <p className="text-base font-semibold">Suitable for pilot feedback</p>
            </div>
            <p className="mt-3 text-sm leading-6">
              You now have documented evidence that the project was independently
              reviewed, challenged, improved, and validated.
            </p>
          </Beat>

          <Beat
            id="proof"
            title="A belief is not a record."
            next="That record is how a path starts."
          >
            <ul className="space-y-3 text-sm leading-6">
              <li>
                <span className="font-medium">Without validation. </span>
                <span className="text-muted-foreground">You believe the project is ready.</span>
              </li>
              <li>
                <span className="font-medium">With validation. </span>
                <span className="text-muted-foreground">
                  You have evidence it was reviewed, challenged, improved, and documented.
                </span>
              </li>
            </ul>
          </Beat>

          <Beat
            id="recognition"
            title="Your path starts with one project."
            next="Your first project can start that path."
          >
            <ol className="space-y-3">
              {RECOGNITION.map((level) => (
                <li key={level.title} className="text-sm leading-6">
                  {level.line}
                </li>
              ))}
            </ol>
          </Beat>

          <Beat id="join" mark="turn" last title="Submit your project.">
            <p className="text-sm font-medium">
              Every Trust Anchor begins with one project submission.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={publishHref}>Submit Your Project</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/discover">Explore Projects</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Beta is open for builders, project validation, Trust Anchors, and Mentor reviews.
            </p>
          </Beat>
        </div>
      </div>
    </div>
  );
}
