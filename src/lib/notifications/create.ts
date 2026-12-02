import type { NotificationCategory } from "@/lib/notifications/categories";
import { categoryForNotificationType } from "@/lib/notifications/categories";
import {
  initialEmailStatus,
  sendNotificationEmail,
} from "@/lib/notifications/email";
import { ctaLabelForNotificationType } from "@/lib/notifications/events";
import type { NotificationType } from "@/lib/notifications/types";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AppNotificationInsert,
  NotificationEntityType,
} from "@/lib/supabase/types";

export async function createNotification(input: {
  userId: string;
  type: NotificationType;
  title: string;
  message?: string;
  href?: string;
  entityType: NotificationEntityType;
  entityId: string;
  createdAt?: string;
  category?: NotificationCategory;
  ctaLabel?: string;
  deliverEmail?: boolean;
}): Promise<void> {
  if (!input.userId) return;
  const deliverEmail = input.deliverEmail === true;
  const category = input.category ?? categoryForNotificationType(input.type);
  try {
    const admin = createAdminClient();
    const base: AppNotificationInsert = {
      user_id: input.userId,
      type: input.type,
      title: input.title,
      message: input.message ?? null,
      body: input.message ?? null,
      href: input.href ?? null,
      entity_type: input.entityType,
      entity_id: input.entityId,
      source_id: input.entityId,
      is_read: false,
      category,
      ...(input.createdAt ? { created_at: input.createdAt } : {}),
    };
    const payload: AppNotificationInsert = {
      ...base,
      channel: deliverEmail ? "both" : "in_app",
      email_status: initialEmailStatus(deliverEmail),
    };
    const inserted = await admin
      .from("notifications")
      .insert(payload)
      .select("id")
      .maybeSingle();

    let notificationId =
      inserted.data && typeof inserted.data.id === "string"
        ? inserted.data.id
        : null;
    let error = inserted.error;

    if (error) {
      if (error.code === "23505") return;
      const withoutCategory: AppNotificationInsert = { ...base };
      delete withoutCategory.category;
      const retry = await admin
        .from("notifications")
        .insert(withoutCategory)
        .select("id")
        .maybeSingle();
      if (retry.error) {
        if (retry.error.code === "23505") return;
        console.error("[notifications] insert failed", retry.error.message);
        return;
      }
      notificationId =
        retry.data && typeof retry.data.id === "string" ? retry.data.id : null;
      error = null;
    }

    if (!deliverEmail || !notificationId || !input.message) return;
    const emailStatus = await sendNotificationEmail({
      userId: input.userId,
      type: input.type,
      subject: input.title,
      message: input.message,
      href: input.href,
      ctaLabel: input.ctaLabel ?? ctaLabelForNotificationType(input.type),
      category,
    });
    await admin
      .from("notifications")
      .update({ email_status: emailStatus })
      .eq("id", notificationId);
  } catch (error) {
    console.error(
      "[notifications] insert failed",
      error instanceof Error ? error.message : error,
    );
  }
}
