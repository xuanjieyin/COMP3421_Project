import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { HttpError, route } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Serves a listing photo from the database. Cached for a day.
 */
export const GET = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { photo: true, photoType: true },
  });

  if (!listing?.photo) {
    throw new HttpError(404, "NO_PHOTO", "This listing has no photo.");
  }

  return new NextResponse(new Uint8Array(listing.photo), {
    status: 200,
    headers: {
      "Content-Type": listing.photoType ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
});
