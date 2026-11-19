import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { reportInput } from "@/lib/schemas";

export const POST = route(async (req) => {
  const user = await requireUser();
  const { listingId, reason } = reportInput.parse(await readJson(req));

  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
  if (listing.sellerId === user.id) {
    throw new HttpError(403, "OWN_LISTING", "You cannot report your own listing.");
  }

  const duplicate = await prisma.report.findFirst({
    where: { listingId, reporterId: user.id, status: "OPEN" },
  });
  if (duplicate) {
    throw new HttpError(409, "ALREADY_REPORTED", "You already reported this listing.");
  }

  const report = await prisma.report.create({
    data: { listingId, reporterId: user.id, reason },
  });

  return NextResponse.json({ id: report.id, status: report.status }, { status: 201 });
});
