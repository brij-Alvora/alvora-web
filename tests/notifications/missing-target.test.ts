import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  ITEM_UNAVAILABLE_MESSAGE,
  missingTargetRedirect,
  notificationReferencesEntityId,
  notificationTargetKind,
  unavailableFallbackPath,
} from "@/lib/notifications/missing-target";
import type { AppNotification } from "@/lib/supabase/types";

const SQL = readFileSync(
  path.resolve("supabase/migrations/20261130_notification_entity_purge.sql"),
  "utf8",
);

function item(
  overrides: Partial<AppNotification>,
): Pick<AppNotification, "entity_type" | "type" | "href" | "entity_id" | "source_id"> {
  return {
    entity_type: "validation_request",
    type: "validation_opportunity",
    href: "/validations/8f30947c-79d1-45b0-a1a4-135da746c692",
    entity_id: "8f30947c-79d1-45b0-a1a4-135da746c692",
    source_id: "8f30947c-79d1-45b0-a1a4-135da746c692",
    ...overrides,
  };
}

describe("missing notification targets", () => {
  it("sends deleted validation requests to Validation Center", () => {
    expect(unavailableFallbackPath("validation_request")).toBe("/validations");
    expect(missingTargetRedirect("validation_request")).toBe(
      "/validations?unavailable=1",
    );
    expect(ITEM_UNAVAILABLE_MESSAGE).toBe("This item is no longer available.");
  });

  it("sends deleted projects to My Projects and reviews to profile", () => {
    expect(missingTargetRedirect("project")).toBe("/projects?unavailable=1");
    expect(missingTargetRedirect("review")).toBe("/profile/edit?unavailable=1");
  });

  it("classifies lifecycle notices so a deleted target does not 404", () => {
    expect(
      notificationTargetKind(
        item({
          type: "validation_needs_assignment",
          href: "/admin/validations/8f30947c-79d1-45b0-a1a4-135da746c692",
        }),
      ),
    ).toBe("validation_request");
    expect(
      notificationTargetKind(
        item({
          entity_type: null,
          type: "review_published",
          href: "/validations/8f30947c-79d1-45b0-a1a4-135da746c692",
        }),
      ),
    ).toBe("review");
    expect(missingTargetRedirect("validation_request")).toContain("unavailable=1");
  });

  it("classifies opportunity notifications as validation request targets", () => {
    expect(notificationTargetKind(item({}))).toBe("validation_request");
    expect(
      notificationTargetKind(
        item({
          entity_type: "review",
          type: "review_received",
          href: "/validations/abc",
        }),
      ),
    ).toBe("review");
  });

  it("matches notification rows the purge trigger would delete", () => {
    const id = "8f30947c-79d1-45b0-a1a4-135da746c692";
    expect(notificationReferencesEntityId(item({}), id)).toBe(true);
    expect(
      notificationReferencesEntityId(
        item({ entity_id: null, source_id: null, href: `/validations/${id}` }),
        id,
      ),
    ).toBe(true);
    expect(notificationReferencesEntityId(item({}), "ca8d110a-5872-40e5-9cc9-bbb9b21be34f")).toBe(
      false,
    );
  });
});

describe("notification entity purge migration", () => {
  it("purges notifications after validation request, project, and review deletes", () => {
    expect(SQL).toContain("purge_notifications_for_deleted_entity");
    expect(SQL).toContain("AFTER DELETE ON public.validation_requests");
    expect(SQL).toContain("AFTER DELETE ON public.projects");
    expect(SQL).toContain("AFTER DELETE ON public.reviews");
    expect(SQL).toContain("entity_id = deleted_id");
    expect(SQL).toContain("href = '/validations/' || deleted_id");
  });
});
