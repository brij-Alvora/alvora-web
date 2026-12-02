import { NextResponse } from "next/server";

import { retryPendingLifecycleEmails } from "@/lib/notifications/reminders";
import { sendStaleReviewReminders } from "@/lib/notifications/reminders";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const header = request.headers.get("authorization");
  if (!secret || header !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reminders = await sendStaleReviewReminders();
  const email = await retryPendingLifecycleEmails();
  return NextResponse.json({ reminders, email });
}
