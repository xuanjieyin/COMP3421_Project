import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listConversationsForUser } from "@/lib/chat";
import { timeAgo } from "@/lib/dates";

export const dynamic = "force-dynamic";

export const metadata = { title: "Chats — Campus Swap" };

export default async function ChatsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "MODERATOR") redirect("/mod");

  const conversations = await listConversationsForUser(user.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Chats</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Your conversations with buyers and sellers.
        </p>
      </div>

      {conversations.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center">
          <MessageCircle className="mx-auto h-6 w-6 text-neutral-400" aria-hidden />
          <p className="mt-2 text-sm text-neutral-600">No conversations yet.</p>
          <p className="mt-1 text-sm text-neutral-500">
            Message a seller from any listing to start one.
          </p>
          <Link href="/" className="mt-2 inline-block text-sm font-medium underline">
            Browse listings
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {conversations.map((conversation) => {
            const iAmBuyer = conversation.buyer.id === user.id;
            const other = iAmBuyer ? conversation.seller : conversation.buyer;
            const last = conversation.lastMessage;
            const preview = last
              ? `${last.senderId === user.id ? "You: " : ""}${last.body}`
              : "No messages yet";

            return (
              <li key={conversation.id}>
                <Link
                  href={`/me/chats/${conversation.id}`}
                  className={`flex gap-3 rounded-lg border p-3 transition-colors ${
                    conversation.unreadCount > 0
                      ? "border-red-200 bg-red-50/60 hover:bg-red-50"
                      : "border-neutral-200 hover:bg-neutral-50"
                  }`}
                >
                  <span className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                    {conversation.listing.photoType ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/listings/${conversation.listing.id}/thumb`}
                        alt={conversation.listing.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                        No photo
                      </span>
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <span className="truncate text-sm font-medium">
                        {conversation.listing.title}
                      </span>
                      {last && (
                        <span className="shrink-0 text-xs text-neutral-500">
                          {timeAgo(new Date(last.createdAt))}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-neutral-600">
                      {iAmBuyer ? other.name : `Buyer: ${other.name}`}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate text-sm text-neutral-700">{preview}</span>
                      {conversation.unreadCount > 0 && (
                        <span className="shrink-0 rounded-full bg-red-700 px-1.5 text-[11px] font-semibold leading-5 text-white">
                          {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
