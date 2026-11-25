import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { assertCanAct, listingStatusFor, nextStatus } from "@/lib/deals";
import { prisma } from "@/lib/db";
import { isExpired } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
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
      // Accepting one offer closes the rest, like choosing a winner on Carousell.
      if (action === "accept") {
        await tx.deal.updateMany({
          where: { listingId: deal.listingId, id: { not: id }, status: "PENDING" },
          data: { status: "DECLINED" },
        });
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
