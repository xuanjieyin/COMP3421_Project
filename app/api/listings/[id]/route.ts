import { NextResponse } from "next/server";
import { requireStudent, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isExpired } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
import { makeThumb } from "@/lib/images";
import { lockListingForUpdate } from "@/lib/locks";
import { decodePhoto, listingPatch } from "@/lib/schemas";
import { listingSummary, publicListing } from "@/lib/serialize";

type Ctx = { params: Promise<{ id: string }> };

const LIVE = ["PENDING", "ACCEPTED"] as const;

export const GET = route(async (_req, ctx: Ctx) => {
  const viewer = await requireUser();
  const { id } = await ctx.params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { seller: { include: { spots: true } } },
  });
  if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");

  const canSeeDeals = viewer.id === listing.sellerId;

  // An accepted deal wins over pending ones; otherwise show the latest offer.
  const activeDeal =
    (await prisma.deal.findFirst({
      where: { listingId: id, status: "ACCEPTED" },
      select: { id: true, status: true, windowStart: true, windowEnd: true, buyerId: true },
    })) ??
    (await prisma.deal.findFirst({
      where: { listingId: id, status: "PENDING" },
      orderBy: { createdAt: "desc" },
      select: { id: true, status: true, windowStart: true, windowEnd: true, buyerId: true },
    }));

  const pendingOfferCount = await prisma.deal.count({
    where: { listingId: id, status: "PENDING" },
  });

  return NextResponse.json({
    ...publicListing(listing),
    expired: isExpired(listing.expiresAt),
    activeDeal: canSeeDeals ? activeDeal : null,
    pendingOfferCount: canSeeDeals ? pendingOfferCount : undefined,
  });
});

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { sellerId: true },
  });
  if (!existing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
  if (existing.sellerId !== user.id) {
    throw new HttpError(403, "FORBIDDEN", "This is not your listing.");
  }

  const data = listingPatch.parse(await readJson(req));
  const photo = data.photo ? decodePhoto(data.photo) : undefined;
  const thumb = photo ? await makeThumb(photo.bytes) : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const listing = await lockListingForUpdate(tx, id);
    if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
    if (listing.sellerId !== user.id) {
      throw new HttpError(403, "FORBIDDEN", "This is not your listing.");
    }
    if (listing.status === "SOLD") {
      throw new HttpError(409, "LOCKED", "Sold listings cannot be edited.");
    }
    if (listing.status === "REMOVED") {
      throw new HttpError(409, "LOCKED", "This listing has been removed.");
    }
    if (listing.status === "RESERVED") {
      throw new HttpError(409, "LOCKED", "A live deal is in progress; finish it first.");
    }
    const accepted = await tx.deal.count({
      where: { listingId: id, status: "ACCEPTED" },
    });
    if (accepted > 0) {
      throw new HttpError(409, "LOCKED", "A live deal is in progress; finish it first.");
    }

    return tx.listing.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.price !== undefined ? { price: data.price } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.condition !== undefined ? { condition: data.condition } : {}),
        ...(photo
          ? {
              photo: new Uint8Array(photo.bytes),
              photoType: photo.type,
              thumb: thumb?.bytes,
              thumbType: thumb?.type,
            }
          : {}),
      },
    });
  });

  return NextResponse.json(listingSummary(updated));
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { sellerId: true },
  });
  if (!existing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
  if (existing.sellerId !== user.id) {
    throw new HttpError(403, "FORBIDDEN", "This is not your listing.");
  }

  await prisma.$transaction(async (tx) => {
    const listing = await lockListingForUpdate(tx, id);
    if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
    if (listing.sellerId !== user.id) {
      throw new HttpError(403, "FORBIDDEN", "This is not your listing.");
    }
    if (listing.status === "SOLD") {
      throw new HttpError(409, "LOCKED", "Sold listings cannot be deleted.");
    }
    if (listing.status === "REMOVED") {
      throw new HttpError(409, "LOCKED", "This listing has been removed.");
    }
    if (listing.status === "RESERVED") {
      throw new HttpError(409, "LOCKED", "A live deal is in progress; finish it first.");
    }
    const live = await tx.deal.count({
      where: { listingId: id, status: { in: [...LIVE] } },
    });
    if (live > 0) {
      throw new HttpError(409, "LOCKED", "A live deal is in progress; finish it first.");
    }

    await tx.listing.update({ where: { id }, data: { status: "REMOVED" } });
  });

  return new NextResponse(null, { status: 204 });
});
