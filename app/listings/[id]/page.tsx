import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DealActions from "@/components/DealActions";
import DealForm from "@/components/DealForm";
import SellerSpotMap from "@/components/SellerSpotMap";
import ReportForm from "@/components/ReportForm";
import { getCurrentUser } from "@/lib/auth";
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
    include: { seller: { include: { spots: true } } },
  });
  if (!listing) notFound();

  const spots = listing.seller.spots;

  const viewer = await getCurrentUser();
  const isOwner = viewer?.id === listing.sellerId;
  const expired = isExpired(listing.expiresAt);

  const activeDeal = await prisma.deal.findFirst({
    where: { listingId: id, status: { in: [...LIVE] } },
    include: { buyer: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const canReserve =
    Boolean(viewer) &&
    !isOwner &&
    listing.status === "AVAILABLE" &&
    !expired;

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
            {isOwner && (
              <Link
                href={`/listings/${listing.id}/edit`}
                className="mt-2 inline-block text-sm font-medium underline"
              >
                Edit this listing
              </Link>
            )}
          </div>

          <div className="rounded-lg border border-neutral-200 p-4 text-sm">
            <p className="text-neutral-600">Seller</p>
            <Link href={`/u/${listing.seller.id}`} className="font-medium hover:underline">
              {listing.seller.name}
            </Link>
            <p className="mt-1 text-neutral-600">
              {listing.seller.scoreCount > 0
                ? `${listing.seller.score.toFixed(1)} ★ from ${listing.seller.scoreCount} rating${listing.seller.scoreCount === 1 ? "" : "s"}`
                : "No ratings yet"}
            </p>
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
              <Link href="/login" className="font-medium underline">Sign in</Link> to reserve this item.
            </p>
          )}

          {canReserve && <DealForm listingId={listing.id} />}

          {isOwner && activeDeal && (
            <div className="rounded-lg border border-neutral-200 p-4">
              <p className="text-sm font-medium">Request from {activeDeal.buyer.name}</p>
              <p className="mt-1 text-xs text-neutral-600">
                {activeDeal.windowStart.toLocaleString()} – {activeDeal.windowEnd.toLocaleTimeString()}
              </p>
              {activeDeal.note && <p className="mt-1 text-xs text-neutral-600">“{activeDeal.note}”</p>}
              <div className="mt-3">
                <DealActions dealId={activeDeal.id} actions={["accept", "decline"]} />
              </div>
            </div>
          )}

          {viewer && !isOwner && (
            <details className="rounded-lg border border-neutral-200 p-4 text-sm">
              <summary className="cursor-pointer font-medium">Report this listing</summary>
              <ReportForm listingId={listing.id} />
            </details>
          )}
        </div>
      </div>

      {spots.length > 0 && (
        <section className="rounded-lg border border-neutral-200 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <p className="text-sm font-medium">Where you will meet</p>
              <p className="mt-1 text-xs text-neutral-600">
                {listing.seller.name} hands items over at one of these spots.
              </p>
            </div>
            <p className="text-[11px] text-neutral-500">Drag to pan · Ctrl + scroll to zoom</p>
          </div>
          <SellerSpotMap
            spots={spots}
            label={`Pickup spots offered by ${listing.seller.name}`}
          />
        </section>
      )}
    </div>
  );
}
