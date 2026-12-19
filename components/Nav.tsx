import { Bell } from "lucide-react";
import Link from "next/link";
import NavLinks from "@/components/NavLinks";
import { getCurrentUser } from "@/lib/auth";
import { unreadMessageCount } from "@/lib/chat";
import { unreadNotificationCount } from "@/lib/notifications";

export default async function Nav() {
  const user = await getCurrentUser();
  const [unread, chatUnread] = user
    ? await Promise.all([unreadNotificationCount(user.id), unreadMessageCount(user.id)])
    : [0, 0];

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Campus Swap
        </Link>

        <NavLinks
          signedIn={Boolean(user)}
          isModerator={user?.role === "MODERATOR"}
          unreadCount={unread}
          chatUnreadCount={chatUnread}
        />

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link
                href="/notifications"
                aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
                className="relative hidden rounded-md p-1.5 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 lg:inline-flex"
              >
                <Bell className="h-5 w-5" aria-hidden />
                {unread > 0 && (
                  <span
                    aria-hidden
                    className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-700 px-1 text-center text-[10px] font-semibold leading-4 text-white"
                  >
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              <Link
                href={`/u/${user.id}`}
                className="max-w-20 truncate text-neutral-700 hover:text-neutral-900 lg:max-w-none"
              >
                {user.name}
              </Link>
              <form action="/api/auth/logout" method="post">
                <button type="submit" className="rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50 lg:px-3 lg:py-1.5 lg:text-sm">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50 lg:inline-flex">
                Sign in
              </Link>
              <Link href="/register" className="hidden rounded-md bg-neutral-900 px-3 py-1.5 text-white hover:bg-neutral-800 lg:inline-flex">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
