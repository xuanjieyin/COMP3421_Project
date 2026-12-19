import { Bell } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import NotificationList from "@/components/NotificationList";
import { getCurrentUser } from "@/lib/auth";
import { timeAgo } from "@/lib/dates";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Notifications — Campus Swap" };

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  const items = notifications.map((n) => ({
    id: n.id,
    type: n.type,
    message: n.message,
    href: n.href,
    read: n.readAt !== null,
    createdAt: timeAgo(n.createdAt),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {unreadCount === 0 ? "You are all caught up." : `${unreadCount} unread`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center">
          <Bell className="mx-auto h-6 w-6 text-neutral-400" aria-hidden />
          <p className="mt-2 text-sm text-neutral-600">Nothing here yet.</p>
          <p className="mt-1 text-sm text-neutral-500">
            Offers, messages, deal updates and ratings will show up here.
          </p>
          <Link href="/" className="mt-2 inline-block text-sm font-medium underline">
            Browse listings
          </Link>
        </div>
      ) : (
        <NotificationList items={items} unreadCount={unreadCount} />
      )}
    </div>
  );
}
