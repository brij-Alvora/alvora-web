import { categoryForNotificationType } from "@/lib/notifications/categories";
import type { NotificationCategory } from "@/lib/notifications/categories";
import {
  renderNotificationEmail,
  renderNotificationEmailText,
} from "@/lib/notifications/email-template";
import { ctaLabelForNotificationType } from "@/lib/notifications/events";
import type { NotificationType } from "@/lib/notifications/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { absoluteUrl } from "@/lib/utils";

const FROM = "Alvora <noreply@alvora-labs.com>";
const REPLY_TO = "hello@alvora-labs.com";

let warnedMissingKey = false;

export function notificationEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function initialEmailStatus(deliverEmail: boolean) {
  return deliverEmail ? "pending" : "skipped";
}

export function safeNotificationPath(href: string | null | undefined) {
  if (!href || !href.startsWith("/") || href.startsWith("//")) {
    return "/notifications";
  }
  return href;
}

export async function emailForUser(userId: string) {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error) return null;
    const email = data.user?.email?.trim().toLowerCase();
    return email || null;
  } catch {
    return null;
  }
}

export async function deliverNotificationEmail(input: {
  to: string;
  subject: string;
  message: string;
  href?: string | null;
  ctaLabel?: string;
  category: NotificationCategory;
}): Promise<"sent" | "skipped" | "pending"> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn(
        "[notifications] RESEND_API_KEY is unset. Lifecycle email stays skipped.",
      );
    }
    return "skipped";
  }
  if (!input.to) return "skipped";

  const path = safeNotificationPath(input.href);
  const ctaUrl = input.ctaLabel ? absoluteUrl(path) : undefined;
  const html = renderNotificationEmail({
    preview: input.subject,
    heading: input.subject,
    message: input.message,
    category: input.category,
    ctaLabel: input.ctaLabel,
    ctaUrl,
  });
  const text = renderNotificationEmailText({
    preview: input.subject,
    heading: input.subject,
    message: input.message,
    category: input.category,
    ctaLabel: input.ctaLabel,
    ctaUrl,
  });

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFICATION_EMAIL_FROM?.trim() || FROM,
        reply_to: REPLY_TO,
        to: [input.to],
        subject: input.subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error(
        "[notifications] email send failed",
        response.status,
        detail.slice(0, 300),
      );
      return "pending";
    }
    return "sent";
  } catch (error) {
    console.error(
      "[notifications] email send failed",
      error instanceof Error ? error.message : error,
    );
    return "pending";
  }
}

export async function sendNotificationEmail(input: {
  userId: string;
  type: NotificationType;
  subject: string;
  message: string;
  href?: string | null;
  ctaLabel?: string;
  category?: NotificationCategory;
}) {
  const to = await emailForUser(input.userId);
  if (!to) return "skipped" as const;
  return deliverNotificationEmail({
    to,
    subject: input.subject,
    message: input.message,
    href: input.href,
    ctaLabel: input.ctaLabel ?? ctaLabelForNotificationType(input.type),
    category: input.category ?? categoryForNotificationType(input.type),
  });
}
