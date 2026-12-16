import Link from "next/link";

import { BrandLockup } from "@/components/brand/alvora-mark";
import { NotificationInbox } from "@/components/notifications/notification-inbox";
import { getAdminContext } from "@/lib/admin/access";
import { logoutAction } from "@/lib/actions/auth";
import {
  getMyNotifications,
  getUnreadNotificationCount,
} from "@/lib/notifications/queries";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const admin = user ? await getAdminContext() : null;
  const unread = user ? await getUnreadNotificationCount(user.id) : 0;
  const recent = user ? await getMyNotifications(user.id, 8) : [];

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <BrandLockup href="/" size="md" />

        <nav
          aria-label="Primary"
          className="flex max-w-[70%] items-center gap-1 overflow-x-auto sm:max-w-none sm:gap-2"
        >
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard">Home</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/discover">Discover</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href="/faq">FAQ</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/projects">Projects</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/validations">Validate</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/reputation">Reputation</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/profile/edit">Profile</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/support">Support</Link>
              </Button>
              <NotificationInbox
                userId={user.id}
                initialUnread={unread}
                initialItems={recent}
              />
              {admin ? (
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">Admin</Link>
                </Button>
              ) : null}
              <form action={logoutAction}>
                <Button type="submit" variant="outline" size="sm">
                  Log out
                </Button>
              </form>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/discover">Discover</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href="/faq">FAQ</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register?intent=builder">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
