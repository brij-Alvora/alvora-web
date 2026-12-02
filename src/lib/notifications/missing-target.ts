import type { AppNotification } from "@/lib/supabase/types";

export const ITEM_UNAVAILABLE_MESSAGE = "This item is no longer available.";
export const ITEM_UNAVAILABLE_QUERY = "unavailable";

export type NotificationTargetKind =
  | "validation_request"
  | "project"
  | "review";

const FALLBACK_PATH: Record<NotificationTargetKind, string> = {
  validation_request: "/validations",
  project: "/projects",
  review: "/profile/edit",
};

export function unavailableFallbackPath(kind: NotificationTargetKind) {
  return FALLBACK_PATH[kind];
}

export function withUnavailableNotice(pathname: string) {
  const [path, existingQuery] = pathname.split("?");
  const params = new URLSearchParams(existingQuery);
  params.set(ITEM_UNAVAILABLE_QUERY, "1");
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function missingTargetRedirect(kind: NotificationTargetKind) {
  return withUnavailableNotice(FALLBACK_PATH[kind]);
}

export function notificationTargetKind(
  item: Pick<AppNotification, "entity_type" | "type" | "href">,
): NotificationTargetKind | null {
  if (item.entity_type === "validation_request") return "validation_request";
  if (item.entity_type === "project") return "project";
  if (item.entity_type === "review") return "review";

  if (
    item.type === "validation_opportunity" ||
    item.type === "validation_completed" ||
    item.type === "validation_request_accepted" ||
    item.type === "validation_request_declined" ||
    item.type === "validation_request_received" ||
    item.type === "reviewer_assigned" ||
    item.type === "review_started" ||
    item.type === "review_invited" ||
    item.type === "review_reminder" ||
    item.type === "validation_needs_assignment" ||
    item.type === "review_acknowledged"
  ) {
    return "validation_request";
  }
  if (
    item.type === "review_received" ||
    item.type === "review_published" ||
    item.type === "review_appreciated"
  ) {
    return "review";
  }
  if (item.type === "project_published" || item.type === "project_score_updated") {
    return "project";
  }

  const href = item.href ?? "";
  if (
    href.startsWith("/validations/") ||
    href.startsWith("/admin/validations/")
  ) {
    return "validation_request";
  }
  if (href.startsWith("/projects/") || href.startsWith("/project/")) return "project";
  return null;
}

export function notificationReferencesEntityId(
  item: Pick<AppNotification, "entity_id" | "source_id" | "href">,
  entityId: string,
) {
  if (!entityId) return false;
  if (item.entity_id === entityId || item.source_id === entityId) return true;
  const href = item.href ?? "";
  return (
    href === `/validations/${entityId}` ||
    href.startsWith(`/validations/${entityId}/`) ||
    href.endsWith(`/${entityId}`) ||
    href.includes(`/${entityId}/`)
  );
}
