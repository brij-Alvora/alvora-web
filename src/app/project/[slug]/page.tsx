import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProjectView } from "@/components/projects/project-view";
import { missingTargetRedirect } from "@/lib/notifications/missing-target";
import { getPublishedProjectBySlug } from "@/lib/project/queries";
import { getProfileByAuthId } from "@/lib/profile/queries";
import { getPublicProjectInsights } from "@/lib/projects/workspace";
import { loadProjectTrustAnchor } from "@/lib/trust-anchor/load";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);
  if (!project) return { title: "Project not found · Alvora" };
  return {
    title: `${project.title} · Alvora`,
    description: project.short_description ?? project.description ?? undefined,
  };
}

export default async function PublicProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);
  if (!project) redirect(missingTargetRedirect("project"));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [owner, performance, trustAnchor] = await Promise.all([
    getProfileByAuthId(project.owner_id),
    getPublicProjectInsights(project.id),
    loadProjectTrustAnchor(project.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <ProjectView
        project={project}
        owner={owner}
        performance={performance}
        trustAnchor={trustAnchor}
        signedIn={Boolean(user)}
        isOwner={user?.id === project.owner_id}
      />
    </div>
  );
}
