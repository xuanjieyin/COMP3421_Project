import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { LISTING_TTL_DAYS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { daysFromNow } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
import { findListings, parseFilters } from "@/lib/listings";
import { makeThumb } from "@/lib/images";
import { decodePhoto, listingInput } from "@/lib/schemas";
import { listingSummary } from "@/lib/serialize";

export const GET = route(async (req) => {
  const url = new URL(req.url);
  const filters = parseFilters(Object.fromEntries(url.searchParams.entries()));
  const result = await findListings(filters);
  return NextResponse.json(result);
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = listingInput.parse(await readJson(req));

  const photo = data.photo ? decodePhoto(data.photo) : null;
  const thumb = photo ? await makeThumb(photo.bytes) : null;

  const listing = await prisma.listing.create({
    data: {
      sellerId: user.id,
      title: data.title,
      description: data.description,
      price: data.price,
      category: data.category,
      condition: data.condition,
      photo: photo ? new Uint8Array(photo.bytes) : null,
      photoType: photo?.type ?? null,
      thumb: thumb ? thumb.bytes : null,
      thumbType: thumb?.type ?? null,
      expiresAt: daysFromNow(LISTING_TTL_DAYS),
    },
  });

  if (!listing) throw new HttpError(500, "CREATE_FAILED", "Could not save the listing.");
  return NextResponse.json(listingSummary(listing), { status: 201 });
});
