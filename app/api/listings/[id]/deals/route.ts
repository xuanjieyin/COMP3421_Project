import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { daysFromNow, isExpired, minutesAgo } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
import { notify, quote } from "@/lib/notifications";
import { dealInput } from "@/lib/schemas";
import { publicDeal } from "@/lib/serialize";

type Ctx = { params: Promise<{ id: string }> };

const LIVE = ["PENDING", "ACCEPTED"] as const;
const MAX_WINDOW_DAYS = 14;

export const POST = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  const input = dealInput.parse(await readJson(req));

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
  if (listing.sellerId === user.id) {
    throw new HttpError(403, "OWN_LISTING", "You cannot reserve your own listing.");
  }
  if (listing.status !== "AVAILABLE" || isExpired(listing.expiresAt)) {
    throw new HttpError(409, "NOT_AVAILABLE", "This listing is no longer available.");
  }

  const start = new Date(input.windowStart);
  const end = new Date(input.windowEnd);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new HttpError(400, "BAD_WINDOW", "Pick a valid pickup window.");
  }
  if (end <= start) {
    throw new HttpError(400, "BAD_WINDOW", "The window must end after it starts.");
  }
  if (start.getTime() < minutesAgo(1)) {
    throw new HttpError(400, "BAD_WINDOW", "Pick a window in the future.");
  }
  if (start.getTime() > daysFromNow(MAX_WINDOW_DAYS).getTime()) {
    throw new HttpError(400, "BAD_WINDOW", "Pick a window within two weeks.");
  }

  // Several buyers may offer on the same listing, but each buyer keeps at most
  // one open offer at a time. The unique index also enforces this.
  const open = await prisma.deal.findFirst({
    where: { listingId: id, buyerId: user.id, status: "PENDING" },
    select: { id: true },
  });
  if (open) {
    throw new HttpError(
      409,
      "ALREADY_OFFERED",
      "You already have a pending offer on this listing.",
    );
  }

  try {
    const deal = await prisma.$transaction(async (tx) => {
      const created = await tx.deal.create({
        data: {
          listingId: id,
          buyerId: user.id,
          windowStart: start,
          windowEnd: end,
          note: input.note?.trim() || null,
          pickupLat: input.pickupLat,
          pickupLng: input.pickupLng,
        },
      });

      await notify(tx, [
        {
          userId: listing.sellerId,
          type: "OFFER_RECEIVED",
          message: `${user.name} wants to buy ${quote(listing.title)}. Review the pickup window they proposed.`,
          href: `/listings/${listing.id}`,
        },
      ]);

      return created;
    });
    return NextResponse.json(publicDeal(deal), { status: 201 });
  } catch (err) {
    // unique index deal_one_pending_per_buyer
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(
        409,
        "ALREADY_OFFERED",
        "You already have a pending offer on this listing.",
      );
    }
    throw err;
  }
});

export const GET = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
  if (listing.sellerId !== user.id) {
    throw new HttpError(403, "FORBIDDEN", "Only the seller can see every request.");
  }

  const deals = await prisma.deal.findMany({
    where: { listingId: id, status: { in: [...LIVE] } },
    orderBy: { createdAt: "desc" },
    include: {
      buyer: { select: { id: true, name: true, score: true, scoreCount: true } },
    },
  });
  return NextResponse.json({
    deals: deals.map((deal) => ({ ...publicDeal(deal), buyer: deal.buyer })),
  });
});
