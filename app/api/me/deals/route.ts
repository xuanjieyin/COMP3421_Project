import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route(async (req) => {
  const user = await requireUser();
  const role = new URL(req.url).searchParams.get("role");

  const where =
    role === "buyer"
      ? { buyerId: user.id }
      : role === "seller"
        ? { listing: { sellerId: user.id } }
        : {
            OR: [{ buyerId: user.id }, { listing: { sellerId: user.id } }],
          };

  const deals = await prisma.deal.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      listing: { select: { id: true, title: true, price: true, sellerId: true } },
      review: { select: { id: true, rating: true } },
      buyer: { select: { id: true, name: true, score: true } },
    },
  });

  return NextResponse.json({
    deals: deals.map((d) => ({
      id: d.id,
      status: d.status,
      windowStart: d.windowStart,
      windowEnd: d.windowEnd,
      note: d.note,
      reviewed: Boolean(d.review),
      myReviewRating: d.review?.rating ?? null,
      listing: d.listing,
      buyer: d.buyer,
      iAmSeller: d.listing.sellerId === user.id,
    })),
  });
});
