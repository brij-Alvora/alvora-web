import { Code2, ExternalLink } from "lucide-react";
import Link from "next/link";

import type { Profile } from "@/lib/supabase/types";
import type { Project } from "@/lib/supabase/types";
import { hasProfileValue } from "@/lib/profile/presentation";
import { displayUrlHost } from "@/lib/profile/presentation";
import { SignupGate } from "@/components/discover/signup-gate";
import { ReportButton } from "@/components/reports/report-button";
import { ProjectInsights } from "@/components/projects/project-insights";
import { TrustAnchorCard } from "@/components/trust/trust-anchor-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ProjectThumbnail } from "@/components/projects/project-thumbnail";
import type { ProjectPerformance } from "@/lib/projects/performance";
import type { TrustAnchor } from "@/lib/trust-anchor/build";

type ProjectViewProps = {
  project: Project;
  owner: Profile | null;
  performance?: ProjectPerformance | null;
  trustAnchor?: TrustAnchor | null;
  signedIn?: boolean;
  isOwner?: boolean;
};

export function ProjectView({
  project,
  owner,
  performance,
  trustAnchor = null,
  signedIn = false,
  isOwner = false,
}: ProjectViewProps) {
  const links = [
    project.demo_url
      ? { href: project.demo_url, label: "Live demo", icon: ExternalLink }
      : null,
    project.github_url
      ? { href: project.github_url, label: "GitHub", icon: Code2 }
      : null,
  ].filter(Boolean) as {
    href: string;
    label: string;
    icon: typeof ExternalLink;
  }[];

  return (
    <article className="mx-auto w-full max-w-[52rem] space-y-4">
      <Card className="overflow-hidden shadow-sm">
        <ProjectThumbnail
          src={project.thumbnail_url}
          alt={project.title}
          variant="hero"
        />
        <CardContent className="space-y-4 p-5 sm:p-8">
          <div className="space-y-2">
            {project.category ? (
              <p className="text-sm font-medium text-primary">
                {project.category}
              </p>
            ) : null}
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {project.title}
            </h1>
            {project.short_description ? (
              <p className="text-base text-foreground/80">
                {project.short_description}
              </p>
            ) : null}
          </div>

          {owner ? (
            <p className="text-sm text-muted-foreground">
              By{" "}
              <Link
                href={`/u/${owner.username}`}
                className="font-medium text-foreground hover:underline"
              >
                {hasProfileValue(owner.full_name)
                  ? owner.full_name
                  : `@${owner.username}`}
              </Link>
            </p>
          ) : null}

          {project.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground"
                >
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {links.map((link) => (
              <Button key={link.href} asChild variant="outline" size="sm">
                <Link href={link.href} target="_blank" rel="noopener noreferrer">
                  <link.icon />
                  {link.label}
                  <span className="hidden text-muted-foreground sm:inline">
                    {displayUrlHost(link.href)}
                  </span>
                </Link>
              </Button>
            ))}
            {isOwner ? (
              <SignupGate
                signedIn={signedIn}
                href={`/validations/new?project_id=${project.id}`}
              >
                Request validation
              </SignupGate>
            ) : !signedIn ? (
              <SignupGate signedIn={false} href="/register?intent=builder">
                Get your work reviewed
              </SignupGate>
            ) : null}
            <ReportButton targetType="project" targetId={project.id} />
          </div>
        </CardContent>
      </Card>

      {trustAnchor ? <TrustAnchorCard anchor={trustAnchor} /> : null}

      {performance ? <ProjectInsights performance={performance} /> : null}

      {project.description ? (
        <Card className="shadow-sm">
          <CardContent className="space-y-3 p-5 sm:p-8">
            <h2 className="text-lg font-semibold tracking-tight">About</h2>
            <Separator />
            <p className="whitespace-pre-wrap text-[0.95rem] leading-7 text-foreground/90">
              {project.description}
            </p>
          </CardContent>
        </Card>
      ) : null}
    </article>
  );
}
