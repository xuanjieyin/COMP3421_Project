import type { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "./db";

/** The shared client or a transaction client — both can create notifications. */
export type NotificationDb = Pick<Prisma.TransactionClient, "notification" | "user">;

export type NewNotification = {
  userId: string;
  type: NotificationType;
  message: string;
  href?: string | null;
};

/**
 * Create notifications in the same transaction as the event that caused them,
 * so a failed request never leaves an orphan notification behind.
 */
export async function notify(db: NotificationDb, items: NewNotification[]) {
  if (items.length === 0) return;
  await db.notification.createMany({
    data: items.map((item) => ({ ...item, href: item.href ?? null })),
  });
}

export const quote = (text: string) => `“${text}”`;

export async function notifyModerators(
  db: NotificationDb,
  item: Omit<NewNotification, "userId">,
) {
  const moderators = await db.user.findMany({
    where: { role: "MODERATOR" },
    select: { id: true },
  });
  await notify(
    db,
    moderators.map((moderator) => ({ ...item, userId: moderator.id })),
  );
}

/** Free text (a note, a report reason) squeezed onto one readable line. */
export function shorten(text: string, max = 80): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

export function withReason(text: string, reason?: string | null): string {
  const clean = reason?.replace(/\s+/g, " ").trim();
  return clean ? `${text} Reason: ${quote(shorten(clean, 160))}.` : text;
}

export function unreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}
