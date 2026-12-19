import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import DealActions from "@/components/DealActions";
import MessageThread from "@/components/MessageThread";
import ReportForm from "@/components/ReportForm";
import ReviewForm from "@/components/ReviewForm";
import { getCurrentUser } from "@/lib/auth";
import { describePickup } from "@/lib/campus/place";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Chat — Campus Swap" };

const PILL: Record<string, string> = {
  PENDING: "border-amber-300 bg-amber-50 text-amber-800",
  ACCEPTED: "border-blue-300 bg-blue-50 text-blue-800",
  COMPLETED: "border-emerald-300 bg-emerald-50 text-emerald-800",
  DECLINED: "border-neutral-300 bg-neutral-50 text-neutral-600",
  CANCELLED: "border-neutral-300 bg-neutral-50 text-neutral-600",
};

type PageProps = { params: Promise<{ id: string }> };

export default async function ChatPage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "MODERATOR") redirect("/mod");

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          price: true,
          status: true,
          photoType: true,
          sellerId: true,
          seller: { select: { id: true, name: true } },
        },
      },
      buyer: { select: { id: true, name: true } },
      messages: {
        where: { removedAt: null },
        orderBy: { createdAt: "asc" },
        take: 200,
      },
    },
  });
  if (!conversation) notFound();

  const iAmBuyer = conversation.buyerId === user.id;
  const iAmSeller = conversation.listing.sellerId === user.id;
  if (!iAmBuyer && !iAmSeller) notFound();

  const other = iAmBuyer ? conversation.listing.seller : conversation.buyer;
  const listing = conversation.listing;

  const deal = await prisma.deal.findFirst({
    where: { listingId: listing.id, buyerId: conversation.buyerId },
    orderBy: { createdAt: "desc" },
    include: { reviews: { select: { id: true, authorId: true, rating: true } } },
  });
  const myReview = deal?.reviews.find((review) => review.authorId === user.id);
  const actions =
    deal?.status === "PENDING"
      ? iAmSeller
        ? (["accept", "decline"] as const)
        : (["cancel"] as const)
      : deal?.status === "ACCEPTED"
        ? iAmSeller
          ? (["complete", "cancel"] as const)
          : (["cancel"] as const)
        : ([] as const);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/me/chats" className="text-sm text-neutral-600 hover:underline">
        ← All chats
      </Link>

      <div className="flex gap-4 rounded-lg border border-neutral-200 p-4">
        <Link
          href={`/listings/${listing.id}`}
          className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100"
          aria-label={`Open ${listing.title}`}
        >
          {listing.photoType ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/listings/${listing.id}/thumb`}
              alt={listing.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[11px] text-neutral-400">
              No photo
            </span>
          )}
        </Link>

        <div className="min-w-0">
          <Link href={`/listings/${listing.id}`} className="font-semibold hover:underline">
            {listing.title}
          </Link>
          <p className="mt-1 text-sm text-neutral-600">
            HK${listing.price} · {listing.status.toLowerCase()}
          </p>
          <p className="mt-1 text-xs text-neutral-600">
            Chatting with{" "}
            <Link href={`/u/${other.id}`} className="font-medium underline">
              {other.name}
            </Link>
          </p>
        </div>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-neutral-600">Report {other.name}</summary>
        <ReportForm target={{ type: "user", id: other.id }} />
      </details>

      {deal && (
        <div className="rounded-lg border border-neutral-200 p-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-sm font-medium">Deal</p>
            <span className={`rounded-full border px-2 py-0.5 text-xs ${PILL[deal.status] ?? PILL.CANCELLED}`}>
              {deal.status.toLowerCase()}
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

          {actions.length > 0 && (
            <div className="mt-3">
              <DealActions
                dealId={deal.id}
                actions={[...actions]}
                labels={!iAmSeller && deal.status === "PENDING" ? { cancel: "Cancel offer" } : undefined}
              />
            </div>
          )}

          {deal.status === "COMPLETED" && (
            <div className="mt-3 border-t border-neutral-100 pt-3">
              {myReview ? (
                <p className="text-xs text-neutral-500">You already rated this deal.</p>
              ) : (
                <ReviewForm dealId={deal.id} />
              )}
            </div>
          )}
        </div>
      )}

      <MessageThread
        conversationId={conversation.id}
        currentUserId={user.id}
        initialMessages={conversation.messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          body: m.body,
          readAt: m.readAt ? m.readAt.toISOString() : null,
          createdAt: m.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
