import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import MessageThread from "@/components/MessageThread";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Chat — Campus Swap" };

type PageProps = { params: Promise<{ id: string }> };

export default async function ChatPage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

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
