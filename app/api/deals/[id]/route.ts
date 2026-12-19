import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth";
import { assertCanAct, listingStatusFor, nextStatus } from "@/lib/deals";
import { prisma } from "@/lib/db";
import { isExpired } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
import { lockListingForUpdate } from "@/lib/locks";
import { type NewNotification, notify, quote } from "@/lib/notifications";
import { dealAction } from "@/lib/schemas";
import { publicDeal } from "@/lib/serialize";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  const { action } = dealAction.parse(await readJson(req));

  const existing = await prisma.deal.findUnique({
    where: { id },
    include: { listing: { select: { id: true, sellerId: true } } },
  });
  if (!existing) throw new HttpError(404, "NOT_FOUND", "That deal does not exist.");
  assertCanAct(existing, action, user, existing.listing.sellerId);

  try {
    let conversationId: string | undefined;
    const updated = await prisma.$transaction(async (tx) => {
      const listing = await lockListingForUpdate(tx, existing.listingId);
      if (!listing) {
        throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
      }

      const deal = await tx.deal.findUnique({ where: { id } });
      if (!deal) throw new HttpError(404, "NOT_FOUND", "That deal does not exist.");
      assertCanAct(deal, action, user, listing.sellerId);

      const to = nextStatus(action, deal.status);
      const expired = isExpired(listing.expiresAt);

      if (action === "accept" && (listing.status !== "AVAILABLE" || expired)) {
        throw new HttpError(409, "NOT_AVAILABLE", "This listing is no longer available.");
      }
      if (
        action === "complete" &&
        listing.status !== "RESERVED"
      ) {
        throw new HttpError(409, "BAD_STATE", "This listing is no longer reserved.");
      }

      const transitioned = await tx.deal.updateMany({
        where: { id, status: deal.status },
        data: { status: to },
      });
      if (transitioned.count !== 1) {
        throw new HttpError(409, "BAD_STATE", "That deal just changed. Refresh and try again.");
      }

      const title = quote(listing.title);
      const notifications: NewNotification[] = [];

      const conversation =
        action === "accept"
          ? await tx.conversation.upsert({
              where: {
                listingId_buyerId: { listingId: deal.listingId, buyerId: deal.buyerId },
              },
              create: { listingId: deal.listingId, buyerId: deal.buyerId },
              update: {},
              select: { id: true },
            })
          : await tx.conversation.findUnique({
              where: {
                listingId_buyerId: { listingId: deal.listingId, buyerId: deal.buyerId },
              },
              select: { id: true },
            });
      conversationId = conversation?.id;
      const chatHref = conversationId ? `/me/chats/${conversationId}` : `/listings/${deal.listingId}`;

      if (action === "accept") {
        const losingOffers = await tx.deal.findMany({
          where: { listingId: deal.listingId, id: { not: id }, status: "PENDING" },
          select: { buyerId: true },
        });

        await tx.deal.updateMany({
          where: { listingId: deal.listingId, id: { not: id }, status: "PENDING" },
          data: { status: "DECLINED" },
        });

        notifications.push(
          ...losingOffers.map((offer) => ({
            userId: offer.buyerId,
            type: "OFFER_DECLINED" as const,
            message: `Your offer on ${title} was declined because the seller accepted another buyer.`,
            href: `/listings/${deal.listingId}`,
          })),
        );
      }

      const nextListingStatus = listingStatusFor(action, deal.status);
      if (nextListingStatus === "RESERVED") {
        const moved = await tx.listing.updateMany({
          where: { id: listing.id, status: "AVAILABLE" },
          data: { status: "RESERVED" },
        });
        if (moved.count !== 1) {
          throw new HttpError(409, "NOT_AVAILABLE", "This listing is no longer available.");
        }
      } else if (nextListingStatus === "SOLD") {
        const moved = await tx.listing.updateMany({
          where: { id: listing.id, status: "RESERVED" },
          data: { status: "SOLD" },
        });
        if (moved.count !== 1) {
          throw new HttpError(409, "BAD_STATE", "This listing is no longer reserved.");
        }
      } else if (nextListingStatus === "AVAILABLE" && listing.status === "RESERVED") {
        await tx.listing.update({
          where: { id: listing.id },
          data: { status: expired ? "EXPIRED" : "AVAILABLE" },
        });
      }

      if (action === "accept") {
        notifications.push({
          userId: deal.buyerId,
          type: "OFFER_ACCEPTED",
          message: `Your offer on ${title} was accepted. Arrange the pickup with the seller in chat.`,
          href: chatHref,
        });
      } else if (action === "decline") {
        notifications.push({
          userId: deal.buyerId,
          type: "OFFER_DECLINED",
          message: `Your offer on ${title} was declined.`,
          href: chatHref,
        });
      } else if (action === "complete") {
        notifications.push({
          userId: deal.buyerId,
          type: "DEAL_COMPLETED",
          message: `The deal for ${title} is complete. Rate the seller.`,
          href: chatHref,
        });
      } else {
        const otherPartyId =
          user.id === listing.sellerId ? deal.buyerId : listing.sellerId;
        const withdrawn = user.id === deal.buyerId && deal.status === "PENDING";
        notifications.push({
          userId: otherPartyId,
          type: "DEAL_CANCELLED",
          message: withdrawn
            ? `The buyer withdrew their offer on ${title}.`
            : `The deal for ${title} was cancelled.`,
          href: chatHref,
        });
      }

      await notify(tx, notifications);

      return tx.deal.findUniqueOrThrow({ where: { id } });
    });

    return NextResponse.json({ ...publicDeal(updated), conversationId });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(
        409,
        "ALREADY_ACCEPTED",
        "Another offer was just accepted for this listing.",
      );
    }
    throw err;
  }
});
