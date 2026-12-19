import { prisma } from "./db";
import { HttpError } from "./http";

export async function conversationForUser(id: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          price: true,
          sellerId: true,
          photoType: true,
          status: true,
          seller: { select: { id: true, name: true } },
        },
      },
      buyer: { select: { id: true, name: true } },
    },
  });
  if (!conversation) {
    throw new HttpError(404, "NOT_FOUND", "That conversation does not exist.");
  }
  const isBuyer = conversation.buyerId === userId;
  const isSeller = conversation.listing.sellerId === userId;
  if (!isBuyer && !isSeller) {
    throw new HttpError(403, "FORBIDDEN", "That conversation is not yours.");
  }
  return conversation;
}

export function otherPartyId(
  conversation: { buyerId: string; listing: { sellerId: string } },
  userId: string,
): string {
  return conversation.buyerId === userId
    ? conversation.listing.sellerId
    : conversation.buyerId;
}

export async function listConversationsForUser(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ buyerId: userId }, { listing: { sellerId: userId } }],
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          price: true,
          status: true,
          photoType: true,
          seller: { select: { id: true, name: true } },
        },
      },
      buyer: { select: { id: true, name: true } },
      messages: {
        where: { removedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, senderId: true, body: true, createdAt: true },
      },
    },
  });

  if (conversations.length === 0) return [];

  const unread = await prisma.message.groupBy({
    by: ["conversationId"],
    where: {
      conversationId: { in: conversations.map((c) => c.id) },
      senderId: { not: userId },
      readAt: null,
      removedAt: null,
    },
    _count: { _all: true },
  });
  const unreadByConversation = new Map(
    unread.map((row) => [row.conversationId, row._count._all]),
  );

  return conversations.map((c) => ({
    id: c.id,
    listing: c.listing,
    buyer: c.buyer,
    seller: c.listing.seller,
    lastMessage: c.messages[0] ?? null,
    unreadCount: unreadByConversation.get(c.id) ?? 0,
    updatedAt: c.updatedAt,
  }));
}

export function unreadMessageCount(userId: string): Promise<number> {
  return prisma.message.count({
    where: {
      readAt: null,
      removedAt: null,
      senderId: { not: userId },
      conversation: {
        OR: [{ buyerId: userId }, { listing: { sellerId: userId } }],
      },
    },
  });
}
