import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { assertCanAct, listingStatusFor, nextStatus } from "@/lib/deals";
import { prisma } from "@/lib/db";
import { isExpired } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
import { type NewNotification, notify, quote } from "@/lib/notifications";
import { dealAction } from "@/lib/schemas";
import { publicDeal } from "@/lib/serialize";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  const { action } = dealAction.parse(await readJson(req));

  const deal = await prisma.deal.findUnique({
    where: { id },
    include: { listing: true },
  });
  if (!deal) throw new HttpError(404, "NOT_FOUND", "That deal does not exist.");

  assertCanAct(deal, action, user, deal.listing.sellerId);
  const to = nextStatus(action, deal.status);

  const expired = isExpired(deal.listing.expiresAt);
  if (action === "accept" && (deal.listing.status !== "AVAILABLE" || expired)) {
    throw new HttpError(409, "NOT_AVAILABLE", "This listing is no longer available.");
  }

  const nextListingStatus = listingStatusFor(action);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const title = quote(deal.listing.title);
      const notifications: NewNotification[] = [];

      // Accepting one offer closes the rest, like choosing a winner on Carousell.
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

      const next = await tx.deal.update({ where: { id }, data: { status: to } });

      if (nextListingStatus) {
        await tx.listing.update({
          where: { id: deal.listingId },
          data: {
            status:
              nextListingStatus === "AVAILABLE" && expired
                ? "EXPIRED"
                : nextListingStatus,
          },
        });
      }

      if (action === "accept") {
        notifications.push({
          userId: deal.buyerId,
          type: "OFFER_ACCEPTED",
          message: `Your offer on ${title} was accepted. Arrange the pickup with the seller.`,
          href: `/listings/${deal.listingId}`,
        });
      } else if (action === "decline") {
        notifications.push({
          userId: deal.buyerId,
          type: "OFFER_DECLINED",
          message: `Your offer on ${title} was declined.`,
          href: `/listings/${deal.listingId}`,
        });
      } else if (action === "complete") {
        notifications.push({
          userId: deal.buyerId,
          type: "DEAL_COMPLETED",
          message: `The deal for ${title} is complete. Rate the seller.`,
          href: `/listings/${deal.listingId}`,
        });
      } else {
        const otherPartyId =
          user.id === deal.listing.sellerId ? deal.buyerId : deal.listing.sellerId;
        const withdrawn = user.id === deal.buyerId && deal.status === "PENDING";
        notifications.push({
          userId: otherPartyId,
          type: "DEAL_CANCELLED",
          message: withdrawn
            ? `The buyer withdrew their offer on ${title}.`
            : `The deal for ${title} was cancelled.`,
          href: `/listings/${deal.listingId}`,
        });
      }

      await notify(tx, notifications);

      return next;
    });

    return NextResponse.json(publicDeal(updated));
  } catch (err) {
    // unique index deal_one_accepted_per_listing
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
