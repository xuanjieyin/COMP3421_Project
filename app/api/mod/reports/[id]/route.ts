import { NextResponse } from "next/server";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { notify, quote, withReason } from "@/lib/notifications";
import { modActionInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const moderator = await requireModerator();
  const { action, reason } = modActionInput.parse(await readJson(req));

  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      listing: { select: { id: true, title: true, sellerId: true } },
      targetUser: { select: { id: true, name: true } },
      message: { select: { id: true, senderId: true, conversationId: true } },
    },
  });
  if (!report) throw new HttpError(404, "NOT_FOUND", "That report does not exist.");
  if (report.status !== "OPEN") {
    throw new HttpError(409, "ALREADY_HANDLED", "This report has already been handled.");
  }
  if (action === "remove" && !reason) {
    throw new HttpError(400, "REASON_REQUIRED", "Give a reason for removing this.");
  }
  if (action === "remove" && report.targetUserId === moderator.id) {
    throw new HttpError(400, "SELF", "You cannot suspend yourself.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const claimed = await tx.report.updateMany({
      where: { id, status: "OPEN" },
      data: { status: action === "remove" ? "ACTIONED" : "DISMISSED" },
    });
    if (claimed.count !== 1) {
      throw new HttpError(409, "ALREADY_HANDLED", "This report has already been handled.");
    }

    const resolution =
      action === "dismiss"
        ? "A moderator reviewed your report and took no action."
        : report.listing
          ? `A moderator removed the listing ${quote(report.listing.title)} that you reported.`
          : report.targetUser
            ? "A moderator suspended the account you reported."
            : "A moderator removed the message you reported.";

    await notify(tx, [
      {
        userId: report.reporterId,
        type: "REPORT_RESOLVED",
        message: withReason(resolution, reason),
        href: `/reports/${report.id}`,
      },
    ]);

    if (action === "remove") {
      if (report.listing) {
        const removed = await tx.listing.updateMany({
          where: { id: report.listing.id, status: { not: "REMOVED" } },
          data: { status: "REMOVED" },
        });
        if (removed.count === 1) {
          await notify(tx, [
            {
              userId: report.listing.sellerId,
              type: "LISTING_REMOVED",
              message: withReason(
                `A moderator removed your listing ${quote(report.listing.title)}.`,
                reason,
              ),
              href: `/listings/${report.listing.id}`,
            },
          ]);
        }
      } else if (report.targetUser) {
        const suspended = await tx.user.updateMany({
          where: { id: report.targetUser.id, suspendedAt: null },
          data: { suspendedAt: new Date() },
        });
        if (suspended.count === 1) {
          await notify(tx, [
            {
              userId: report.targetUser.id,
              type: "ACCOUNT_SUSPENDED",
              message: withReason(
                "A moderator suspended your account. You cannot make offers or post listings while it is suspended.",
                reason,
              ),
              href: null,
            },
          ]);
        }
      } else if (report.message) {
        const removed = await tx.message.updateMany({
          where: { id: report.message.id, removedAt: null },
          data: { removedAt: new Date() },
        });
        if (removed.count === 1) {
          await notify(tx, [
            {
              userId: report.message.senderId,
              type: "MESSAGE_REMOVED",
              message: withReason(
                "A moderator removed one of your messages after a report.",
                reason,
              ),
              href: `/me/chats/${report.message.conversationId}`,
            },
          ]);
        }
      }
    }

    return tx.report.findUniqueOrThrow({ where: { id } });
  });

  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    handledBy: moderator.id,
  });
});
