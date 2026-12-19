import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import DealForm from "@/components/DealForm";
import { getCurrentUser } from "@/lib/auth";
import { categoryName } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { isExpired } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { title: true },
  });
  if (!listing) return { title: "Listing not found — Campus Swap" };
  return { title: `Make an offer on ${listing.title} — Campus Swap` };
}

export default async function OfferPage({ params }: PageProps) {
  const { id } = await params;

  const listing = await prisma.listing.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      price: true,
      category: true,
      sellerId: true,
      status: true,
      expiresAt: true,
      seller: { select: { name: true, spots: { select: { id: true, label: true, lat: true, lng: true } } } },
    },
  });
  if (!listing) notFound();

  const viewer = await getCurrentUser();
  if (!viewer) redirect(`/login?next=/listings/${id}/offer`);
  if (viewer.role === "MODERATOR") redirect(`/listings/${id}`);
  if (viewer.id === listing.sellerId) redirect(`/listings/${id}`);

  const pendingOffer = await prisma.deal.findFirst({
    where: { listingId: id, buyerId: viewer.id, status: "PENDING" },
    select: { id: true, windowStart: true, windowEnd: true },
  });

  const unavailable = pendingOffer
    ? "You already have a pending offer on this listing."
    : listing.status !== "AVAILABLE" || isExpired(listing.expiresAt)
      ? "This listing is no longer available to offer on."
      : null;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href={`/listings/${id}`} className="text-sm text-neutral-600 hover:underline">
        ← Back to listing
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Make an offer</h1>
        <p className="mt-1 text-sm text-neutral-600">
          <Link href={`/listings/${id}`} className="font-medium hover:underline">
            {listing.title}
          </Link>{" "}
          · HK${listing.price} · {categoryName(listing.category)} · sold by {listing.seller.name}
        </p>
      </div>

      {unavailable ? (
        <div className="rounded-lg border border-neutral-200 p-4 text-sm">
          <p className="font-medium">{unavailable}</p>
          {pendingOffer && (
            <p className="mt-1 text-neutral-600">
              Pickup {pendingOffer.windowStart.toLocaleString()} –{" "}
              {pendingOffer.windowEnd.toLocaleTimeString()}
            </p>
          )}
          <Link
            href={`/listings/${id}`}
            className="mt-3 inline-block rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50"
          >
            Back to listing
          </Link>
        </div>
      ) : (
        <DealForm listingId={listing.id} spots={listing.seller.spots} />
      )}
    </div>
  );
}
