export const PUBLISH_BEFORE_VALIDATION =
  "Publish this project before requesting validation.";

export const REVIEW_REQUESTED_TITLE = "Review requested.";

export const REVIEW_REQUESTED_COPY = [
  "For this founding cohort, Alvora matches every validation request with a Builder or a Mentor.",
  "You'll be notified when that person accepts or begins the review.",
] as const;

export const REVIEWER_EMPTY_QUEUE_COPY = [
  "There are no review requests available right now.",
  "Alvora will notify you when a builder requests validation.",
] as const;

export function isPublishedForValidation(
  status: string | null | undefined,
): boolean {
  return status === "published";
}

export function publishedProjectsForValidation<T extends { status: string }>(
  projects: T[],
): T[] {
  return projects.filter((project) => isPublishedForValidation(project.status));
}
