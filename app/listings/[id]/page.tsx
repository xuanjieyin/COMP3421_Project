import type { Metadata } from "next";
import { MapPin, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import DealActions from "@/components/DealActions";
import ModListingActions from "@/components/ModListingActions";
import SellerSpotMap from "@/components/SellerSpotMap";
import ReportForm from "@/components/ReportForm";
import StartChatButton from "@/components/StartChatButton";
import { getCurrentUser } from "@/lib/auth";
import { describePickup } from "@/lib/campus/place";
import { categoryName, conditionName } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { isExpired, timeAgo } from "@/lib/dates";

export const dynamic = "force-dynamic";

const LIVE = ["PENDING", "ACCEPTED"] as const;

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { title: true, price: true, description: true },
  });
  if (!listing) return { title: "Listing not found — Campus Swap" };
  return {
    title: `${listing.title} — HK$${listing.price} — Campus Swap`,
    description: listing.description.slice(0, 160),
  };
}

export default async function ListingPage({ params }: PageProps) {
  const { id } = await params;

  const listing = await prisma.listing.findUnique({
    where: { id },
    // explicit select: the photo and thumb bytes are served by their own routes
    select: {
      id: true,
      sellerId: true,
      title: true,
      description: true,
      price: true,
      category: true,
      condition: true,
      status: true,
      photoType: true,
      createdAt: true,
      expiresAt: true,
      seller: { include: { spots: true } },
      deals: {
        where: { status: { in: [...LIVE] } },
        include: {
          buyer: { select: { id: true, name: true, score: true, scoreCount: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!listing) notFound();

  const spots = listing.seller.spots;

  const viewer = await getCurrentUser();
  if (!viewer) redirect(`/login?next=/listings/${id}`);
  const isOwner = viewer.id === listing.sellerId;
  const isModerator = viewer.role === "MODERATOR";
  const expired = isExpired(listing.expiresAt);

  const pendingOffers = listing.deals.filter((deal) => deal.status === "PENDING");
  const acceptedDeal = listing.deals.find((deal) => deal.status === "ACCEPTED");

  // A buyer sees their own latest offer, including one that was declined.
  const myDeal =
    viewer && !isOwner
      ? await prisma.deal.findFirst({
          where: { listingId: id, buyerId: viewer.id },
          orderBy: { createdAt: "desc" },
        })
      : null;
  const hasOpenOffer = myDeal?.status === "PENDING" || myDeal?.status === "ACCEPTED";

  const myChat = !isOwner
    ? await prisma.conversation.findUnique({
        where: { listingId_buyerId: { listingId: id, buyerId: viewer.id } },
        select: { id: true },
      })
    : null;
  const acceptedChat = acceptedDeal
    ? await prisma.conversation.findUnique({
        where: {
          listingId_buyerId: { listingId: id, buyerId: acceptedDeal.buyerId },
        },
        select: { id: true },
      })
    : null;

  const canReserve =
    Boolean(viewer) &&
    !isOwner &&
    !isModerator &&
    !hasOpenOffer &&
    listing.status === "AVAILABLE" &&
    !expired;

  // The seller sees where each live buyer wants to meet on the same map.
  const buyerPoints = isOwner
    ? [...pendingOffers, ...(acceptedDeal ? [acceptedDeal] : [])]
        .filter((deal) => deal.pickupLat !== null && deal.pickupLng !== null)
        .map((deal) => ({
          id: deal.id,
          lat: deal.pickupLat as number,
          lng: deal.pickupLng as number,
          label: deal.buyer.name,
        }))
    : [];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="text-sm text-neutral-600 hover:underline">
        ← Back to browse
      </Link>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
            {listing.photoType ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/listings/${listing.id}/photo`}
                alt={listing.title}
                className="aspect-[4/3] w-full object-contain"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center text-sm text-neutral-400">
                No photo
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{listing.title}</h1>
            <p className="mt-1 text-xl font-semibold">HK${listing.price}</p>
            <p className="mt-2 text-sm text-neutral-600">
              {categoryName(listing.category)} · {conditionName(listing.condition)}
            </p>
            {isOwner && (listing.status === "AVAILABLE" || listing.status === "EXPIRED") && (
              <Link
                href={`/listings/${listing.id}/edit`}
                className="mt-2 inline-block text-sm font-medium underline"
              >
                Edit this listing
              </Link>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-neutral-500">Seller</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                PolyU account
              </span>
            </div>
            <Link href={`/u/${listing.seller.id}`} className="mt-1 inline-block font-semibold hover:underline">
              {listing.seller.name}
            </Link>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-neutral-600">
              {listing.seller.scoreCount > 0 ? (
                <>
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden />
                  {listing.seller.score.toFixed(1)} from {listing.seller.scoreCount} rating
                  {listing.seller.scoreCount === 1 ? "" : "s"}
                </>
              ) : (
                "New seller · no ratings yet"
              )}
            </p>
            {!isOwner && !isModerator && (
              <div className="mt-3">
                <StartChatButton listingId={listing.id} conversationId={myChat?.id} />
              </div>
            )}
            {isModerator && listing.status !== "REMOVED" && (
              <div className="mt-3 border-t border-neutral-100 pt-3">
                <p className="text-xs text-neutral-500">Moderator action</p>
                <div className="mt-2">
                  <ModListingActions listingId={listing.id} />
                </div>
              </div>
            )}
            <div className="mt-3 border-t border-neutral-100 pt-3">
              <p className="inline-flex items-center gap-1 font-medium">
                <MapPin className="h-4 w-4 text-neutral-500" aria-hidden />
                Campus meetup
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                {spots.length > 0
                  ? `${spots.length} preferred meetup location${spots.length === 1 ? "" : "s"} shown on the map below.`
                  : "Suggest a campus meeting point when you make an offer."}
                {spots.length > 0 && " You can suggest a different campus point in your offer."}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-neutral-500">Status</dt>
            <dd className="font-medium">{listing.status.toLowerCase()}</dd>
            <dt className="text-neutral-500">Posted</dt>
            <dd>{timeAgo(listing.createdAt)}</dd>
            <dt className="text-neutral-500">Expires</dt>
            <dd>{expired ? "expired" : listing.expiresAt.toLocaleDateString()}</dd>
          </dl>

          <p className="whitespace-pre-line text-sm text-neutral-700">{listing.description}</p>

          {/* actions */}
          {!viewer && (
            <p className="text-sm text-neutral-600">
              <Link href={`/login?next=/listings/${listing.id}/offer`} className="font-medium underline">
                Sign in
              </Link>{" "}
              to make an offer on this item.
            </p>
          )}

          {canReserve && (
            <div>
              <Link
                href={`/listings/${listing.id}/offer`}
                className="inline-flex w-full items-center justify-center rounded-md bg-neutral-900 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-800 sm:w-auto"
              >
                Make an offer
              </Link>
              <p className="mt-2 text-xs text-neutral-500">
                Propose a pickup time and campus meeting point, or message the seller first.
              </p>
            </div>
          )}

          {!isOwner && pendingOffers.length > 0 && !hasOpenOffer && (
            <p className="text-sm text-neutral-600">
              {pendingOffers.length} offer{pendingOffers.length === 1 ? "" : "s"} pending
              {viewer ? " — yours could be next." : " — sign in to make an offer."}
            </p>
          )}

          {!isOwner && myDeal && (
            <div className="rounded-lg border border-neutral-200 p-4">
              <p className="text-sm font-medium">
                {myDeal.status === "PENDING"
                  ? "Your offer is pending"
                  : myDeal.status === "ACCEPTED"
                    ? "Your offer was accepted"
                    : myDeal.status === "DECLINED"
                      ? "Your offer was declined"
                      : myDeal.status === "CANCELLED"
                        ? "Your offer was cancelled"
                        : "Deal completed"}
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                Pickup {myDeal.windowStart.toLocaleString()} – {myDeal.windowEnd.toLocaleTimeString()}
              </p>
              {myDeal.pickupLat !== null && myDeal.pickupLng !== null && (
                <p className="mt-1 text-xs text-neutral-600">
                  Meeting point: {describePickup(myDeal.pickupLat, myDeal.pickupLng)}
                </p>
              )}
              {myDeal.note && <p className="mt-1 text-xs text-neutral-600">“{myDeal.note}”</p>}
              {(myDeal.status === "ACCEPTED" || myDeal.status === "PENDING") && (
                <div className="mt-3 flex flex-wrap items-start gap-2">
                  <DealActions
                    dealId={myDeal.id}
                    actions={["cancel"]}
                    labels={myDeal.status === "PENDING" ? { cancel: "Cancel offer" } : undefined}
                  />
                  {myChat && (
                    <Link
                      href={`/me/chats/${myChat.id}`}
                      className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
                    >
                      Open chat
                    </Link>
                  )}
                </div>
              )}
              <details className="mt-3 text-xs text-neutral-600">
                <summary className="cursor-pointer">Report this seller</summary>
                <ReportForm target={{ type: "user", id: listing.sellerId }} />
              </details>
            </div>
          )}

          {isOwner && (
            <div className="rounded-lg border border-neutral-200 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium">Offers</p>
                <span className="text-xs text-neutral-500">
                  {pendingOffers.length} pending
                </span>
              </div>

              {pendingOffers.length === 0 ? (
                <p className="mt-2 text-xs text-neutral-600">
                  No pending offers. Buyers can propose a meeting point and pickup window.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {pendingOffers.map((offer) => (
                    <li key={offer.id} className="rounded-md border border-neutral-200 p-3">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <Link
                          href={`/u/${offer.buyer.id}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {offer.buyer.name}
                        </Link>
                        <span className="text-xs text-neutral-500">
                          {offer.buyer.scoreCount > 0
                            ? `${offer.buyer.score.toFixed(1)} ★ from ${offer.buyer.scoreCount} rating${offer.buyer.scoreCount === 1 ? "" : "s"}`
                            : "No ratings yet"}
                        </span>
                        <span className="text-xs text-neutral-400">
                          offered {timeAgo(offer.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-600">
                        Pickup {offer.windowStart.toLocaleString()} – {offer.windowEnd.toLocaleTimeString()}
                      </p>
                      {offer.pickupLat !== null && offer.pickupLng !== null && (
                        <p className="mt-1 text-xs text-neutral-600">
                          Wants to meet {describePickup(offer.pickupLat, offer.pickupLng)}
                        </p>
                      )}
                      {offer.note && (
                        <p className="mt-1 text-xs text-neutral-600">“{offer.note}”</p>
                      )}
                      <div className="mt-2">
                        <DealActions
                          dealId={offer.id}
                          actions={["accept", "decline"]}
                          goToChatOnAccept
                        />
                      </div>
                      <details className="mt-2 text-xs text-neutral-600">
                        <summary className="cursor-pointer">Report this buyer</summary>
                        <ReportForm target={{ type: "user", id: offer.buyer.id }} />
                      </details>
                    </li>
                  ))}
                </ul>
              )}

              {acceptedDeal && (
                <div className="mt-3 rounded-md border border-blue-200 bg-blue-50 p-3">
                  <p className="text-sm font-medium text-blue-900">
                    Accepted — {acceptedDeal.buyer.name}
                  </p>
                  <p className="mt-1 text-xs text-blue-900/80">
                    Pickup {acceptedDeal.windowStart.toLocaleString()} – {acceptedDeal.windowEnd.toLocaleTimeString()}
                  </p>
                  {acceptedDeal.note && (
                    <p className="mt-1 text-xs text-blue-900/80">“{acceptedDeal.note}”</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-start gap-2">
                    <DealActions dealId={acceptedDeal.id} actions={["complete", "cancel"]} />
                    {acceptedChat && (
                      <Link
                        href={`/me/chats/${acceptedChat.id}`}
                        className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm hover:bg-neutral-50"
                      >
                        Chat with {acceptedDeal.buyer.name}
                      </Link>
                    )}
                  </div>
                  <details className="mt-2 text-xs text-blue-900/80">
                    <summary className="cursor-pointer">Report this buyer</summary>
                    <ReportForm target={{ type: "user", id: acceptedDeal.buyer.id }} />
                  </details>
                </div>
              )}
            </div>
          )}

          {viewer && !isOwner && !isModerator && (
            <details className="rounded-lg border border-neutral-200 p-4 text-sm">
              <summary className="cursor-pointer font-medium">Report this listing</summary>
              <ReportForm target={{ type: "listing", id: listing.id }} />
            </details>
          )}
        </div>
      </div>

      {(spots.length > 0 || buyerPoints.length > 0) && (
        <section className="rounded-lg border border-neutral-200 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <p className="text-sm font-medium">
                {spots.length > 0
                  ? `${listing.seller.name}'s preferred meetup locations`
                  : "Pickup map"}
              </p>
              {spots.length > 0 && (
                <p className="mt-1 text-xs text-neutral-600">
                  Suggestions only — buyers can offer to meet anywhere on campus.
                </p>
              )}
              {buyerPoints.length > 0 && (
                <p className="mt-1 text-xs text-neutral-600">
                  Blue pins are where buyers have offered to meet.
                </p>
              )}
            </div>
          </div>
          <SellerSpotMap
            spots={spots}
            points={buyerPoints}
            label={`Preferred meetup locations of ${listing.seller.name}`}
          />
        </section>
      )}
    </div>
  );
}
