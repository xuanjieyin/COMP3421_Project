import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireStudent, requireUser } from "@/lib/auth";
import { listConversationsForUser } from "@/lib/chat";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { conversationInput } from "@/lib/schemas";

export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json({ conversations: await listConversationsForUser(user.id) });
});

export const POST = route(async (req) => {
  const user = await requireStudent();
  const { listingId } = conversationInput.parse(await readJson(req));

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sellerId: true },
  });
  if (!listing) throw new HttpError(404, "NOT_FOUND", "That listing does not exist.");
  if (listing.sellerId === user.id) {
    throw new HttpError(403, "OWN_LISTING", "You cannot message yourself about your own listing.");
  }

  const existing = await prisma.conversation.findUnique({
    where: { listingId_buyerId: { listingId, buyerId: user.id } },
    select: { id: true },
  });
  if (existing) return NextResponse.json({ id: existing.id });

  try {
    const created = await prisma.conversation.create({
      data: { listingId, buyerId: user.id },
      select: { id: true },
    });
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const raced = await prisma.conversation.findUnique({
        where: { listingId_buyerId: { listingId, buyerId: user.id } },
        select: { id: true },
      });
      if (raced) return NextResponse.json({ id: raced.id });
    }
    throw err;
  }
});
