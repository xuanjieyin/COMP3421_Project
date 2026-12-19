import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { lockUserForUpdate } from "@/lib/locks";
import { notify, quote, shorten } from "@/lib/notifications";
import { reviewInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  const input = reviewInput.parse(await readJson(req));

  let review;
  try {
    review = await prisma.$transaction(async (tx) => {
      const deal = await tx.deal.findUnique({
        where: { id },
        include: { listing: true },
      });
      if (!deal) throw new HttpError(404, "NOT_FOUND", "That deal does not exist.");

      const sellerId = deal.listing.sellerId;
      if (user.id !== deal.buyerId && user.id !== sellerId) {
        throw new HttpError(403, "FORBIDDEN", "You are not part of this deal.");
      }
      if (deal.status !== "COMPLETED") {
        throw new HttpError(409, "NOT_COMPLETED", "You can only rate a completed deal.");
      }

      const [firstUserId, secondUserId] = [deal.buyerId, sellerId].sort();
      await lockUserForUpdate(tx, firstUserId);
      await lockUserForUpdate(tx, secondUserId);

      const fresh = await tx.deal.findUnique({
        where: { id },
        select: { status: true },
      });
      if (!fresh || fresh.status !== "COMPLETED") {
        throw new HttpError(409, "NOT_COMPLETED", "You can only rate a completed deal.");
      }

      const existing = await tx.review.findUnique({
        where: { dealId_authorId: { dealId: id, authorId: user.id } },
        select: { id: true },
      });
      if (existing) {
        throw new HttpError(409, "ALREADY_REVIEWED", "You have already rated this deal.");
      }

      const targetId = user.id === deal.buyerId ? sellerId : deal.buyerId;
      const created = await tx.review.create({
        data: {
          dealId: id,
          authorId: user.id,
          targetId,
          rating: input.rating,
          comment: input.comment?.trim() || null,
        },
      });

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
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "ALREADY_REVIEWED", "You have already rated this deal.");
    }
    throw err;
  }

  return NextResponse.json(
    { id: review.id, dealId: review.dealId, rating: review.rating, comment: review.comment },
    { status: 201 },
  );
});
