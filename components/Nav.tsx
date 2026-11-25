import { Bell } from "lucide-react";
import Link from "next/link";
import NavLinks from "@/components/NavLinks";
import { getCurrentUser } from "@/lib/auth";
import { unreadNotificationCount } from "@/lib/notifications";

export default async function Nav() {
  const user = await getCurrentUser();
  const unread = user ? await unreadNotificationCount(user.id) : 0;

  return (
    <header className="border-b border-neutral-200">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Campus Swap
        </Link>

        <NavLinks signedIn={Boolean(user)} isModerator={user?.role === "MODERATOR"} />

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link
                href="/notifications"
                aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
                className="relative rounded-md p-1.5 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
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
              <Link href={`/u/${user.id}`} className="text-neutral-700 hover:text-neutral-900">
                {user.name}
              </Link>
              <form action="/api/auth/logout" method="post">
                <button type="submit" className="rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
                Sign in
              </Link>
              <Link href="/register" className="rounded-md bg-neutral-900 px-3 py-1.5 text-white hover:bg-neutral-800">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
