import Link from "next/link";
import { redirect } from "next/navigation";

import { GuidanceNote } from "@/components/guidance/guidance-note";
import { ValidationRequestForm } from "@/components/validation/validation-request-form";
import { VALIDATION_REQUEST_GUIDANCE } from "@/lib/content/beta-guidance";
import {
  getAccessibleProject,
  getMyProjects,
} from "@/lib/project/queries";
import { createClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/supabase/types";
import {
  PUBLISH_BEFORE_VALIDATION,
  isPublishedForValidation,
  publishedProjectsForValidation,
} from "@/lib/validation/beta-launch";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "New validation request · Alvora",
};

type PageProps = {
  searchParams: Promise<{ project_id?: string }>;
};

function PublishBeforeValidation({
  projectId,
}: {
  projectId?: string;
}) {
  const href = projectId ? `/projects/${projectId}/edit` : "/projects/new";
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{PUBLISH_BEFORE_VALIDATION}</p>
      <Button asChild>
        <Link href={href}>Publish Project</Link>
      </Button>
    </div>
  );
}

export default async function NewValidationRequestPage({
  searchParams,
}: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { project_id: projectId } = await searchParams;
  const mine = await getMyProjects();
  const projects: Project[] = [...mine];

  if (projectId && !projects.some((project) => project.id === projectId)) {
    const extra = await getAccessibleProject(projectId);
    if (extra) projects.unshift(extra);
  }

  const published = publishedProjectsForValidation(projects);
  const requested = projectId
    ? projects.find((project) => project.id === projectId)
    : undefined;
  const requestedDraft =
    requested && !isPublishedForValidation(requested.status) ? requested : null;
  const defaultProjectId =
    requested && isPublishedForValidation(requested.status)
      ? requested.id
      : published[0]?.id;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Request validation
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Associate a published project, choose a review type, and describe what
          you need.
        </p>
      </div>
      <GuidanceNote className="space-y-2">
        <p className="font-medium text-foreground">
          {VALIDATION_REQUEST_GUIDANCE.whoHeading}
        </p>
        <p>{VALIDATION_REQUEST_GUIDANCE.whoBody}</p>
        <p>{VALIDATION_REQUEST_GUIDANCE.matching}</p>
        <p>{VALIDATION_REQUEST_GUIDANCE.requestTip}</p>
      </GuidanceNote>
      <Card>
        <CardHeader>
          <CardTitle>Request details</CardTitle>
          <CardDescription>
            New requests start as Open. You can move them to In Review or Completed later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requestedDraft ? (
            <PublishBeforeValidation projectId={requestedDraft.id} />
          ) : published.length === 0 ? (
            <PublishBeforeValidation
              projectId={mine.find((project) => !isPublishedForValidation(project.status))?.id}
            />
          ) : (
            <ValidationRequestForm
              projects={published}
              defaultProjectId={defaultProjectId}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
