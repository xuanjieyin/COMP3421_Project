import Link from "next/link";
import { redirect } from "next/navigation";
import DealActions from "@/components/DealActions";
import ReviewForm from "@/components/ReviewForm";
import SellerSpotMap from "@/components/SellerSpotMap";
import { getCurrentUser } from "@/lib/auth";
import { describePickup } from "@/lib/campus/place";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const PILL: Record<string, string> = {
  PENDING: "border-amber-300 bg-amber-50 text-amber-800",
  ACCEPTED: "border-blue-300 bg-blue-50 text-blue-800",
  COMPLETED: "border-emerald-300 bg-emerald-50 text-emerald-800",
  DECLINED: "border-neutral-300 bg-neutral-50 text-neutral-600",
  CANCELLED: "border-neutral-300 bg-neutral-50 text-neutral-600",
};

export default async function MyDealsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "MODERATOR") redirect("/mod");

  const deals = await prisma.deal.findMany({
    where: {
      OR: [{ buyerId: user.id }, { listing: { sellerId: user.id } }],
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          price: true,
          sellerId: true,
          photoType: true,
          seller: {
            select: {
              name: true,
              spots: { select: { id: true, label: true, lat: true, lng: true } },
            },
          },
        },
      },
      buyer: { select: { id: true, name: true } },
      reviews: { select: { id: true, authorId: true, rating: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">My deals</h1>

      {deals.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center">
          <p className="text-sm text-neutral-600">No deals yet.</p>
          <Link href="/" className="mt-2 inline-block text-sm font-medium underline">Browse listings</Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {deals.map((deal) => {
            const isSeller = deal.listing.sellerId === user.id;
            const actions =
              deal.status === "PENDING"
                ? isSeller
                  ? (["accept", "decline"] as const)
                  : (["cancel"] as const)
                : deal.status === "ACCEPTED"
                  ? isSeller
                    ? (["complete", "cancel"] as const)
                    : (["cancel"] as const)
                  : ([] as const);

            const myReview = deal.reviews.find((review) => review.authorId === user.id);
            const canReview = deal.status === "COMPLETED" && !myReview;
            const spots = deal.listing.seller.spots;
            const live = deal.status === "PENDING" || deal.status === "ACCEPTED";

            return (
              <li key={deal.id} className="rounded-lg border border-neutral-200 p-4">
                <div className="flex gap-4">
                  <Link
                    href={`/listings/${deal.listing.id}`}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100"
                    aria-label={`Open ${deal.listing.title}`}
                  >
                    {deal.listing.photoType ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/listings/${deal.listing.id}/photo`}
                        alt={deal.listing.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[11px] text-neutral-400">
                        No photo
                      </span>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <Link href={`/listings/${deal.listing.id}`} className="font-medium hover:underline">
                        {deal.listing.title}
                      </Link>
                      <span className="text-sm text-neutral-600">HK${deal.listing.price}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-xs ${PILL[deal.status] ?? PILL.CANCELLED}`}>
                        {deal.status.toLowerCase()}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {isSeller ? `buyer: ${deal.buyer.name}` : "you are the buyer"}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-neutral-600">
                      Pickup {deal.windowStart.toLocaleString()} – {deal.windowEnd.toLocaleTimeString()}
                    </p>
                    {deal.pickupLat !== null && deal.pickupLng !== null && (
                      <p className="mt-1 text-xs text-neutral-600">
                        Meeting point: {describePickup(deal.pickupLat, deal.pickupLng)}
                      </p>
                    )}
                    {deal.note && <p className="mt-1 text-xs text-neutral-600">“{deal.note}”</p>}

                    {spots.length > 0 ? (
                      <p className="mt-1 text-xs text-neutral-600">
                        Meetup locations:{" "}
                        {spots.map((spot) => spot.label).join(" · ")}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-neutral-500">
                        The seller has not added a meetup location yet.
                      </p>
                    )}

                    {live && spots.length > 0 && (
                      <details className="mt-2 text-xs text-neutral-600">
                        <summary className="cursor-pointer">Show meetup locations on the map</summary>
                        <SellerSpotMap
                          spots={spots}
                          points={
                            deal.pickupLat !== null && deal.pickupLng !== null
                              ? [{ id: deal.id, lat: deal.pickupLat, lng: deal.pickupLng, label: "Meeting point" }]
                              : []
                          }
                          label={`Preferred meetup locations of ${deal.listing.seller.name}`}
                        />
                      </details>
                    )}

                    <div className="mt-3 flex flex-wrap items-start gap-4">
                      <DealActions
                        dealId={deal.id}
                        actions={[...actions]}
                        labels={!isSeller && deal.status === "PENDING" ? { cancel: "Cancel offer" } : undefined}
                        goToChatOnAccept
                      />
                      {canReview && <ReviewForm dealId={deal.id} />}
                      {myReview && <span className="text-xs text-neutral-500">You already rated this deal.</span>}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
