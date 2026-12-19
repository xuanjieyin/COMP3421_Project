import { notFound, redirect } from "next/navigation";
import ListingEditForm from "@/components/ListingEditForm";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditListingPage({ params }: PageProps) {
  const { id } = await params;

  const listing = await prisma.listing.findUnique({
    where: { id },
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
    },
  });
  if (!listing) notFound();

  const viewer = await getCurrentUser();
  if (!viewer) redirect(`/login?next=/listings/${id}/edit`);
  if (viewer.role === "MODERATOR") redirect(`/listings/${id}`);
  if (viewer.id !== listing.sellerId) redirect(`/listings/${id}`);
  if (listing.status !== "AVAILABLE" && listing.status !== "EXPIRED") {
    redirect(`/listings/${id}`);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit listing</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Your meetup locations come from your profile, so they apply to every listing.
        </p>
      </div>

      <ListingEditForm
        listing={{
          id: listing.id,
          title: listing.title,
          description: listing.description,
          price: listing.price,
          category: listing.category,
          condition: listing.condition,
          hasPhoto: Boolean(listing.photoType),
        }}
      />
    </div>
  );
}
