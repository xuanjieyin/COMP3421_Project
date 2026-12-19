import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import ModUserActions from "@/components/ModUserActions";
import ReportForm from "@/components/ReportForm";
import SellerSpotMap from "@/components/SellerSpotMap";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function ProfilePage({ params }: PageProps) {
  const { id } = await params;

  const viewer = await getCurrentUser();
  if (!viewer) redirect(`/login?next=/u/${id}`);

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      spots: { orderBy: { createdAt: "asc" } },
      received: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { author: { select: { name: true } } },
      },
      listings: {
        where: { status: "AVAILABLE", expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          price: true,
          category: true,
          condition: true,
          photoType: true,
          createdAt: true,
        },
      },
      _count: { select: { listings: true } },
    },
  });
  if (!user) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {user.scoreCount > 0
            ? `${user.score.toFixed(1)} ★ · ${user.scoreCount} rating${user.scoreCount === 1 ? "" : "s"}`
            : "No ratings yet"}
          {" · "}
          {user._count.listings} listing{user._count.listings === 1 ? "" : "s"}
        </p>
        {viewer.id !== user.id && viewer.role !== "MODERATOR" && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-neutral-600">Report this user</summary>
            <ReportForm target={{ type: "user", id: user.id }} />
          </details>
        )}
        {viewer.role === "MODERATOR" && viewer.id !== user.id && (
          <div className="mt-3 rounded-lg border border-neutral-200 p-3">
            <p className="text-xs text-neutral-500">
              Account status: {user.suspendedAt ? "suspended" : "active"}
            </p>
            <div className="mt-2">
              <ModUserActions userId={user.id} suspended={Boolean(user.suspendedAt)} />
            </div>
          </div>
        )}
      </div>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Live listings</h2>
        {user.listings.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">No live listings right now.</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {user.listings.map((listing) => (
              <ListingCard
                key={listing.id}
                id={listing.id}
                title={listing.title}
                price={listing.price}
                category={listing.category}
                condition={listing.condition}
                hasPhoto={Boolean(listing.photoType)}
                postedAt={listing.createdAt}
              />
            ))}
          </div>
        )}
      </section>

      {user.spots.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Preferred meetup locations</h2>
          <SellerSpotMap
            spots={user.spots}
            label={`Preferred meetup locations of ${user.name}`}
            heightClassName="h-72"
          />
        </section>
      )}

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Reviews</h2>
        {user.received.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">Nothing yet — this member has not completed a deal.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {user.received.map((review) => (
              <li key={review.id} className="rounded-lg border border-neutral-200 p-3 text-sm">
                <p className="font-medium">
                  {"★".repeat(review.rating)}
                  <span className="text-neutral-400">{"★".repeat(5 - review.rating)}</span>
                  <span className="ml-2 text-xs font-normal text-neutral-500">by {review.author.name}</span>
                </p>
                {review.comment && <p className="mt-1 text-neutral-700">{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/" className="text-sm text-neutral-600 hover:underline">
        ← Back to browse
      </Link>
    </div>
  );
}
