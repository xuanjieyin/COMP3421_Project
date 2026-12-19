import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { lockUserForUpdate } from "@/lib/locks";
import { notify, quote, shorten } from "@/lib/notifications";
import { reportInput } from "@/lib/schemas";

type ReportTarget =
  | { kind: "listing"; id: string; label: string }
  | { kind: "user"; id: string; label: string }
  | { kind: "message"; id: string; label: string };

async function resolveTarget(
  userId: string,
  input: { listingId?: string; targetUserId?: string; messageId?: string },
): Promise<ReportTarget> {
  if (input.listingId) {
    const listing = await prisma.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, title: true, sellerId: true },
    });
    if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
    if (listing.sellerId === userId) {
      throw new HttpError(403, "OWN_LISTING", "You cannot report your own listing.");
    }
    return { kind: "listing", id: listing.id, label: listing.title };
  }

  if (input.targetUserId) {
    const target = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true },
    });
    if (!target) throw new HttpError(404, "NOT_FOUND", "That user does not exist.");
    if (target.id === userId) {
      throw new HttpError(403, "SELF", "You cannot report yourself.");
    }
    return { kind: "user", id: target.id, label: target.name };
  }

  if (input.messageId) {
    const message = await prisma.message.findUnique({
      where: { id: input.messageId },
      select: {
        id: true,
        senderId: true,
        removedAt: true,
        sender: { select: { name: true } },
        conversation: {
          select: { buyerId: true, listing: { select: { sellerId: true } } },
        },
      },
    });
    if (!message) throw new HttpError(404, "NOT_FOUND", "That message does not exist.");
    const participant =
      message.conversation.buyerId === userId ||
      message.conversation.listing.sellerId === userId;
    if (!participant) {
      throw new HttpError(403, "FORBIDDEN", "That message is not in your chat.");
    }
    if (message.senderId === userId) {
      throw new HttpError(403, "SELF", "You cannot report your own message.");
    }
    if (message.removedAt) {
      throw new HttpError(409, "REMOVED", "That message has already been removed.");
    }
    return { kind: "message", id: message.id, label: message.sender.name };
  }

  throw new HttpError(400, "NO_TARGET", "Report a listing, user or message.");
}

export const POST = route(async (req) => {
  const user = await requireUser();
  const input = reportInput.parse(await readJson(req));
  const target = await resolveTarget(user.id, input);

  const duplicateWhere =
    target.kind === "listing"
      ? { listingId: target.id }
      : target.kind === "user"
        ? { targetUserId: target.id }
        : { messageId: target.id };

  const report = await prisma.$transaction(async (tx) => {
    await lockUserForUpdate(tx, user.id);

    const duplicate = await tx.report.findFirst({
      where: { ...duplicateWhere, reporterId: user.id, status: "OPEN" },
      select: { id: true },
    });
    if (duplicate) {
      throw new HttpError(409, "ALREADY_REPORTED", "You already reported this.");
    }

    const created = await tx.report.create({
      data: {
        reporterId: user.id,
        reason: input.reason,
        ...(target.kind === "listing"
          ? { listingId: target.id }
          : target.kind === "user"
            ? { targetUserId: target.id }
            : { messageId: target.id }),
      },
    });

    const moderators = await tx.user.findMany({
      where: { role: "MODERATOR" },
      select: { id: true },
    });
    await notify(
      tx,
      moderators.map((moderator) => ({
        userId: moderator.id,
        type: "REPORT_RECEIVED" as const,
        message: `${user.name} reported ${quote(target.label)}: ${quote(shorten(input.reason))}`,
        href: "/mod",
      })),
    );

    return created;
  });

  return NextResponse.json({ id: report.id, status: report.status }, { status: 201 });
});
