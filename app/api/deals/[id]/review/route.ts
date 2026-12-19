import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { notify, quote, shorten } from "@/lib/notifications";
import { reviewInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  const input = reviewInput.parse(await readJson(req));

  const deal = await prisma.deal.findUnique({
    where: { id },
    include: { listing: true, review: true },
  });
  if (!deal) throw new HttpError(404, "NOT_FOUND", "That deal does not exist.");

  const sellerId = deal.listing.sellerId;
  if (user.id !== deal.buyerId && user.id !== sellerId) {
    throw new HttpError(403, "FORBIDDEN", "You are not part of this deal.");
  }
  if (deal.status !== "COMPLETED") {
    throw new HttpError(409, "NOT_COMPLETED", "You can only rate a completed deal.");
  }
  if (deal.review) {
    throw new HttpError(409, "ALREADY_REVIEWED", "This deal has already been rated.");
  }

  const targetId = user.id === deal.buyerId ? sellerId : deal.buyerId;

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        dealId: id,
        authorId: user.id,
        targetId,
        rating: input.rating,
        comment: input.comment?.trim() || null,
      },
    });

    // keep the denormalised score on User in sync
    const agg = await tx.review.aggregate({
      where: { targetId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await tx.user.update({
      where: { id: targetId },
      data: { score: agg._avg.rating ?? 0, scoreCount: agg._count._all },
    });

    const comment = created.comment ? `: ${quote(shorten(created.comment, 60))}` : "";
    await notify(tx, [
      {
        userId: targetId,
        type: "REVIEW_RECEIVED",
        message: `${user.name} rated you ${input.rating}/5 for ${quote(deal.listing.title)}${comment}.`,
        href: `/listings/${deal.listingId}`,
      },
    ]);

    return created;
  });

  return NextResponse.json(
    { id: review.id, dealId: review.dealId, rating: review.rating, comment: review.comment },
    { status: 201 },
  );
});
