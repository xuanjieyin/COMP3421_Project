import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { conditionName } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const LIVE = ["PENDING", "ACCEPTED"] as const;

export default async function MyListingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me/listings");
  if (user.role === "MODERATOR") redirect("/mod");

  const listings = await prisma.listing.findMany({
    where: { sellerId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      deals: {
        where: { status: { in: [...LIVE] } },
        include: { buyer: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">My listings</h1>
        <div className="flex items-center gap-2">
          <Link href="/me/spots" className="rounded-md border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-50">
            Meetup locations
          </Link>
          <Link href="/listings/new" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
            Sell something
          </Link>
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center">
          <p className="text-sm text-neutral-600">You have not listed anything yet.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {listings.map((listing) => (
            <li key={listing.id} className="rounded-lg border border-neutral-200 p-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <Link href={`/listings/${listing.id}`} className="font-medium hover:underline">
                  {listing.title}
                </Link>
                <span className="text-sm text-neutral-600">HK${listing.price}</span>
                <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-xs">{listing.status.toLowerCase()}</span>
                <span className="text-xs text-neutral-500">
                  {conditionName(listing.condition)}
                </span>
                {(listing.status === "AVAILABLE" || listing.status === "EXPIRED") && (
                  <Link href={`/listings/${listing.id}/edit`} className="text-xs font-medium underline">
                    Edit
                  </Link>
                )}
              </div>

              {listing.deals.some((d) => d.status === "PENDING") ? (
                <div className="mt-3 rounded-md bg-neutral-50 p-3">
                  <p className="text-xs font-medium text-neutral-700">
                    {listing.deals.filter((d) => d.status === "PENDING").length} pending offer
                    {listing.deals.filter((d) => d.status === "PENDING").length === 1 ? "" : "s"} — open the listing to accept one or decline the rest.
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    from {listing.deals.filter((d) => d.status === "PENDING").map((d) => d.buyer.name).join(", ")}
                  </p>
                </div>
              ) : listing.deals.some((d) => d.status === "ACCEPTED") ? (
                <div className="mt-3 rounded-md bg-blue-50 p-3">
                  <p className="text-xs font-medium text-blue-900">
                    Accepted — {listing.deals.find((d) => d.status === "ACCEPTED")?.buyer.name}.
                    Mark it completed after the handover.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-neutral-500">No live requests yet.</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
