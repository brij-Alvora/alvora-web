import Link from "next/link";
import { redirect } from "next/navigation";

import { NotificationActions } from "@/components/notifications/notification-actions";
import { NotificationIcon } from "@/components/notifications/notification-icon";
import { formatDiscoverDate } from "@/lib/discover/format";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_LABELS,
  isNotificationCategory,
} from "@/lib/notifications/categories";
import { notificationHref } from "@/lib/notifications/href";
import {
  getMyNotifications,
  unreadCount,
} from "@/lib/notifications/queries";
import { NOTIFICATION_TYPE_LABELS } from "@/lib/notifications/types";
import { isNotificationUnread } from "@/lib/notifications/types";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Notifications · Alvora",
};

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ view?: string; category?: string }>;
};

function centerHref(view: string, category: string | null) {
  const params = new URLSearchParams();
  if (view !== "all") params.set("view", view);
  if (category) params.set("category", category);
  const query = params.toString();
  return query ? `/notifications?${query}` : "/notifications";
}

export default async function NotificationsPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/notifications");

  const { view, category: categoryParam } = await searchParams;
  const requestedCategory = categoryParam ?? "";
  const category = isNotificationCategory(requestedCategory)
    ? requestedCategory
    : null;
  const items = await getMyNotifications(user.id);
  const unread = unreadCount(items);
  const inCategory = category
    ? items.filter((item) => item.category === category)
    : items;
  const visible =
    view === "unread"
      ? inCategory.filter(isNotificationUnread)
      : view === "history"
        ? inCategory.filter((item) => !isNotificationUnread(item))
        : inCategory;

  const tabs = [
    { id: "all", label: "All", href: centerHref("all", category), count: inCategory.length },
    {
      id: "unread",
      label: "Unread",
      href: centerHref("unread", category),
      count: unreadCount(inCategory),
    },
    {
      id: "history",
      label: "History",
      href: centerHref("history", category),
      count: inCategory.length - unreadCount(inCategory),
    },
  ] as const;

  const active = view === "unread" || view === "history" ? view : "all";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Notification Center
          </h1>
          <p className="text-sm text-muted-foreground">
            {unread} unread · {items.length} total
          </p>
        </div>
        {unread > 0 ? <NotificationActions /> : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={centerHref(active, null)}
          className={cn(
            "rounded-full px-3 py-1 text-sm",
            category === null
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground",
          )}
        >
          All
        </Link>
        {NOTIFICATION_CATEGORIES.map((id) => {
          const count = unreadCount(
            items.filter((item) => item.category === id),
          );
          return (
            <Link
              key={id}
              href={centerHref(active, id)}
              className={cn(
                "rounded-full px-3 py-1 text-sm",
                category === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {NOTIFICATION_CATEGORY_LABELS[id]} {count}
            </Link>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "rounded-full px-3 py-1 text-sm",
              active === tab.id
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground",
            )}
          >
            {tab.label} {tab.count}
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          {active === "unread"
            ? "You’re all caught up."
            : category
              ? `No ${NOTIFICATION_CATEGORY_LABELS[category].toLowerCase()} notifications yet.`
              : "No notifications yet. Reviews, validations, and reputation updates will appear here."}
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((item) => (
            <li key={item.id}>
              <Card
                className={
                  isNotificationUnread(item)
                    ? "border-primary/30 shadow-sm"
                    : "shadow-sm"
                }
              >
                <CardContent className="flex gap-3 p-4">
                  <NotificationIcon type={item.type} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      {item.category
                        ? `${NOTIFICATION_CATEGORY_LABELS[item.category]} · `
                        : ""}
                      {NOTIFICATION_TYPE_LABELS[item.type]}
                    </p>
                    <p className="font-medium">{item.title}</p>
                    {item.message ? (
                      <p className="whitespace-pre-line text-sm text-muted-foreground">
                        {item.message}
                      </p>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      {formatDiscoverDate(item.created_at)}
                    </p>
                    <NotificationActions
                      id={item.id}
                      href={notificationHref(item)}
                      unread={isNotificationUnread(item)}
                    />
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
