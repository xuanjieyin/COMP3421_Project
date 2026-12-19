import { NextResponse } from "next/server";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { notify, quote, withReason } from "@/lib/notifications";
import { modListingInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  await requireModerator();
  const { reason } = modListingInput.parse(await readJson(req));

  const listing = await prisma.$transaction(async (tx) => {
    const existing = await tx.listing.findUnique({
      where: { id },
      select: { id: true, title: true, sellerId: true, status: true },
    });
    if (!existing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");

    const removed = await tx.listing.updateMany({
      where: { id, status: { not: "REMOVED" } },
      data: { status: "REMOVED" },
    });
    if (removed.count !== 1) {
      throw new HttpError(409, "ALREADY_REMOVED", "This listing has already been removed.");
    }

    await notify(tx, [
      {
        userId: existing.sellerId,
        type: "LISTING_REMOVED",
        message: withReason(
          `A moderator removed your listing ${quote(existing.title)}.`,
          reason,
        ),
        href: `/listings/${id}`,
      },
    ]);
    return existing;
  });

  return NextResponse.json({ id: listing.id, status: "REMOVED" });
});
