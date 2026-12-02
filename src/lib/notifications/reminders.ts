import { categoryForNotificationType } from "@/lib/notifications/categories";
import { mapNotification } from "@/lib/notifications/map-notification";
import { notifyUsers } from "@/lib/notifications/dispatch";
import { sendNotificationEmail } from "@/lib/notifications/email";
import { ctaLabelForNotificationType, reviewReminderDays } from "@/lib/notifications/events";
import { noticeForReviewReminder } from "@/lib/notifications/lifecycle-plan";
import { isReviewReminderDue } from "@/lib/notifications/reminder-rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapValidationRequest } from "@/lib/validation/map-request";

export async function sendStaleReviewReminders(now = new Date()) {
  const quietDays = reviewReminderDays();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("validation_requests")
    .select("*")
    .in("status", ["assigned", "in_review"])
    .not("assigned_reviewer_id", "is", null)
    .order("assigned_at", { ascending: true })
    .limit(100);
  if (error || !data) return { sent: 0 };

  let sent = 0;
  for (const row of data) {
    const request = mapValidationRequest(row as Record<string, unknown>);
    const reviewerId = request?.assigned_reviewer_id;
    if (!request || !reviewerId) continue;

    const { data: review } = await admin
      .from("reviews")
      .select("id")
      .eq("validation_request_id", request.id)
      .eq("reviewer_id", reviewerId)
      .limit(1)
      .maybeSingle();

    const due = isReviewReminderDue({
      status: request.status,
      assignedAt: request.assigned_at,
      lastRemindedAt: request.last_reminded_at,
      hasReview: Boolean(review?.id),
      now,
      quietDays,
    });
    if (!due) continue;

    const reminder = noticeForReviewReminder({
      requestId: request.id,
      reviewerId,
    });
    await notifyUsers(reminder.userIds, {
      type: reminder.type,
      title: reminder.title,
      message: reminder.message,
      href: reminder.href,
      entityType: reminder.entityType,
      entityId: reminder.entityId,
      category: reminder.category,
      ctaLabel: reminder.ctaLabel,
      deliverEmail: true,
    });
    await admin
      .from("validation_requests")
      .update({ last_reminded_at: now.toISOString() })
      .eq("id", request.id);
    sent += 1;
  }
  return { sent };
}

export async function retryPendingLifecycleEmails(now = new Date()) {
  const admin = createAdminClient();
  const cutoff = new Date(now.getTime() - 2 * 60 * 1000).toISOString();
  const { data, error } = await admin
    .from("notifications")
    .select("*")
    .eq("email_status", "pending")
    .lt("created_at", cutoff)
    .order("created_at", { ascending: true })
    .limit(25);
  if (error || !data) return { retried: 0, sent: 0 };

  let sent = 0;
  for (const row of data) {
    const item = mapNotification(row as Record<string, unknown>);
    if (!item?.message) continue;
    const emailStatus = await sendNotificationEmail({
      userId: item.user_id,
      type: item.type,
      subject: item.title,
      message: item.message,
      href: item.href,
      ctaLabel: ctaLabelForNotificationType(item.type),
      category: item.category ?? categoryForNotificationType(item.type),
    });
    if (emailStatus === "pending") continue;
    await admin
      .from("notifications")
      .update({ email_status: emailStatus })
      .eq("id", item.id);
    if (emailStatus === "sent") sent += 1;
  }
  return { retried: data.length, sent };
}
