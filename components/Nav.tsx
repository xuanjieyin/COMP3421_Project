import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function Nav() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-neutral-200">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Campus Swap
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm text-neutral-700">
          <Link href="/" className="hover:text-neutral-900">
            Browse
          </Link>
          {user && (
            <>
              <Link href="/listings/new" className="hover:text-neutral-900">
                Sell
              </Link>
              <Link href="/me/listings" className="hover:text-neutral-900">
                My listings
              </Link>
              <Link href="/me/deals" className="hover:text-neutral-900">
                My deals
              </Link>
              {user.role === "MODERATOR" && (
                <Link href="/mod" className="font-medium text-red-700 hover:text-red-800">
                  Moderation
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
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
