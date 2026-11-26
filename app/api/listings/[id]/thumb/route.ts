import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { HttpError, route } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/**
 * The 300 px copy used by the browse grid. Falls back to the original if the
 * row predates thumbnails, so old listings keep working (just slower).
 */
export const GET = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  // Only fetch the original when the row predates thumbnails: selecting both
  // columns would drag the full image across the network on every card.
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { thumb: true, thumbType: true },
  });

  let bytes = listing?.thumb;
  let type = listing?.thumbType ?? "image/webp";

  if (!bytes) {
    const full = await prisma.listing.findUnique({
      where: { id },
      select: { photo: true, photoType: true },
    });
    bytes = full?.photo;
    type = full?.photoType ?? "image/jpeg";
  }

  if (!bytes) {
    throw new HttpError(404, "NO_PHOTO", "This listing has no photo.");
  }

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": type ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
});
