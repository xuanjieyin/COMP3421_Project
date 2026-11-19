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

  const nextListingStatus = listingStatusFor(action);
  const expired = isExpired(deal.listing.expiresAt);

  const [updated] = await prisma.$transaction([
    prisma.deal.update({ where: { id }, data: { status: to } }),
    prisma.listing.update({
      where: { id: deal.listingId },
      data: {
        status:
          nextListingStatus === "AVAILABLE" && expired ? "EXPIRED" : nextListingStatus,
      },
    }),
  ]);

  return NextResponse.json(publicDeal(updated));
});
