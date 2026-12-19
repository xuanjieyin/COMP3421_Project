import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { describePickup } from "@/lib/campus/place";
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
      listing: {
        select: {
          id: true,
          title: true,
          price: true,
          sellerId: true,
          seller: {
            select: {
              name: true,
              spots: { select: { id: true, label: true, lat: true, lng: true } },
            },
          },
        },
      },
      reviews: { select: { id: true, authorId: true, rating: true } },
      buyer: { select: { id: true, name: true, score: true } },
    },
  });

  return NextResponse.json({
    deals: deals.map((d) => {
      const myReview = d.reviews.find((review) => review.authorId === user.id);
      return {
      id: d.id,
      status: d.status,
      windowStart: d.windowStart,
      windowEnd: d.windowEnd,
      note: d.note,
      pickupLat: d.pickupLat,
      pickupLng: d.pickupLng,
      pickupLabel:
        d.pickupLat !== null && d.pickupLng !== null ? describePickup(d.pickupLat, d.pickupLng) : null,
      reviewed: Boolean(myReview),
      myReviewRating: myReview?.rating ?? null,
      listing: {
        id: d.listing.id,
        title: d.listing.title,
        price: d.listing.price,
        sellerId: d.listing.sellerId,
      },
      seller: { name: d.listing.seller.name },
      pickupSpots: d.listing.seller.spots.map((s) => ({
        id: s.id,
        label: s.label,
        lat: s.lat,
        lng: s.lng,
      })),
      buyer: d.buyer,
      iAmSeller: d.listing.sellerId === user.id,
      };
    }),
  });
});
