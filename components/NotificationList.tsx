"use client";

import {
  BadgeCheck,
  Ban,
  CheckCheck,
  CircleCheck,
  CircleX,
  Flag,
  Handshake,
  MessageCircle,
  ShieldCheck,
  Star,
  Tag,
  Trash,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type NotificationView = {
  id: string;
  type: string;
  message: string;
  href: string | null;
  read: boolean;
  /** Already formatted by the page so server and client render the same text. */
  createdAt: string;
};

const ICONS: Record<string, LucideIcon> = {
  OFFER_RECEIVED: Tag,
  OFFER_ACCEPTED: Handshake,
  OFFER_DECLINED: CircleX,
  DEAL_COMPLETED: CircleCheck,
  DEAL_CANCELLED: Undo2,
  REVIEW_RECEIVED: Star,
  REPORT_RECEIVED: Flag,
  LISTING_REMOVED: Trash,
  MESSAGE_REMOVED: Trash,
  ACCOUNT_SUSPENDED: Ban,
  ACCOUNT_REINSTATED: ShieldCheck,
  MESSAGE_RECEIVED: MessageCircle,
  REPORT_RESOLVED: CheckCheck,
  REPORT_MESSAGE: MessageCircle,
};

export default function NotificationList({
  items,
  unreadCount,
}: {
  items: NotificationView[];
  unreadCount: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markAllRead() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/notifications", { method: "PATCH" });
    setBusy(false);
    if (!res.ok) {
      setError("That did not work. Try again.");
      return;
    }
    router.refresh();
  }

  // Fire-and-forget: the badge and the list are re-rendered on the next page load.
  function markRead(id: string) {
    void fetch(`/api/notifications/${id}`, { method: "PATCH", keepalive: true });
  }

  return (
    <div className="flex flex-col gap-3">
      {unreadCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-neutral-600">
            {unreadCount} unread of {items.length}
          </p>
          <button
            type="button"
            onClick={markAllRead}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50 disabled:opacity-60"
          >
            <CheckCheck className="h-4 w-4" aria-hidden />
            {busy ? "Marking…" : "Mark all as read"}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {items.map((item) => {
          const Icon = ICONS[item.type] ?? BadgeCheck;
          const row = (
            <div className="flex items-start gap-3">
              <span
                className={
                  item.read
                    ? "mt-0.5 rounded-full border border-neutral-200 p-2 text-neutral-500"
                    : "mt-0.5 rounded-full border border-red-200 bg-white p-2 text-red-700"
                }
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-neutral-800">
                  {!item.read && <span className="sr-only">Unread: </span>}
                  {item.message}
                </span>
                <span className="mt-0.5 block text-xs text-neutral-500">{item.createdAt}</span>
              </span>
              {!item.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red-700" aria-hidden />}
            </div>
          );

          const className = `block rounded-lg border p-3 transition-colors ${
            item.read ? "border-neutral-200 hover:bg-neutral-50" : "border-red-200 bg-red-50/60 hover:bg-red-50"
          }`;

          if (item.href) {
            return (
              <li key={item.id}>
                <Link href={item.href} className={className} onClick={() => markRead(item.id)}>
                  {row}
                </Link>
              </li>
            );
          }

          return (
            <li key={item.id}>
              <button
                type="button"
                className={`${className} w-full text-left`}
                onClick={() => {
                  if (item.read) return;
                  markRead(item.id);
                  router.refresh();
                }}
              >
                {row}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
