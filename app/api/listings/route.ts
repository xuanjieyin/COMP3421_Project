import { NextResponse } from "next/server";
import { requireStudent, requireUser } from "@/lib/auth";
import { LISTING_TTL_DAYS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { daysFromNow } from "@/lib/dates";
import { HttpError, readJson, route } from "@/lib/http";
import { findListings, parseFilters } from "@/lib/listings";
import { makeThumb } from "@/lib/images";
import { decodePhoto, listingInput } from "@/lib/schemas";
import { listingSummary } from "@/lib/serialize";

export const GET = route(async (req) => {
  await requireUser();
  const url = new URL(req.url);
  const filters = parseFilters(Object.fromEntries(url.searchParams.entries()));
  const result = await findListings(filters);
  return NextResponse.json(result);
});

export const POST = route(async (req) => {
  const user = await requireStudent();
  const data = listingInput.parse(await readJson(req));

  const photo = decodePhoto(data.photo);
  const thumb = await makeThumb(photo.bytes);

  const listing = await prisma.listing.create({
    data: {
      sellerId: user.id,
      title: data.title,
      description: data.description,
      price: data.price,
      category: data.category,
      condition: data.condition,
      photo: new Uint8Array(photo.bytes),
      photoType: photo.type,
      thumb: thumb.bytes,
      thumbType: thumb.type,
      expiresAt: daysFromNow(LISTING_TTL_DAYS),
    },
  });

  if (!listing) throw new HttpError(500, "CREATE_FAILED", "Could not save the listing.");
  return NextResponse.json(listingSummary(listing), { status: 201 });
});
