import { createAdminClient } from "@/lib/supabase/admin";

export async function purgeNotificationsForEntity(entityId: string) {
  if (!entityId) return;
  try {
    const admin = createAdminClient();
    const hrefs = [
      `/validations/${entityId}`,
      `/validations/${entityId}/review`,
      `/admin/validations/${entityId}`,
      `/projects/${entityId}`,
      `/projects/${entityId}/edit`,
      `/projects/${entityId}/feedback`,
    ];
    await admin.from("notifications").delete().eq("entity_id", entityId);
    await admin.from("notifications").delete().eq("source_id", entityId);
    await admin.from("notifications").delete().in("href", hrefs);
  } catch (error) {
    console.error(
      "[notifications] purge for entity failed",
      error instanceof Error ? error.message : error,
    );
  }
}
