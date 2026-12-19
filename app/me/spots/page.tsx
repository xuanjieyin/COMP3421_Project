import Link from "next/link";
import { redirect } from "next/navigation";
import SpotManager from "@/components/SpotManager";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function MySpotsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me/spots");
  if (user.role === "MODERATOR") redirect("/mod");

  const spots = await prisma.pickupSpot.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Preferred meetup locations</h1>
        <p className="mt-1 text-sm text-neutral-600">
          These apply to every listing you post. Buyers see them on your listings and your profile.
        </p>
      </div>

      <SpotManager initial={spots.map((s) => ({ id: s.id, label: s.label, lat: s.lat, lng: s.lng }))} />

      <Link href="/me/listings" className="text-sm text-neutral-600 hover:underline">
        ← My listings
      </Link>
    </div>
  );
}
