import { NextResponse } from "next/server";
import { requireStudent, requireUser } from "@/lib/auth";
import { conversationForUser, otherPartyId } from "@/lib/chat";
import { prisma } from "@/lib/db";
import { readJson, route } from "@/lib/http";
import { notify, quote, shorten } from "@/lib/notifications";
import { messageInput } from "@/lib/schemas";
import { publicMessage } from "@/lib/serialize";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  await conversationForUser(id, user.id);

  const messages = await prisma.message.findMany({
    where: { conversationId: id, removedAt: null },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  return NextResponse.json({ messages: messages.map(publicMessage) });
});

export const POST = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  const conversation = await conversationForUser(id, user.id);
  const { body } = messageInput.parse(await readJson(req));
  const recipientId = otherPartyId(conversation, user.id);

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: { conversationId: id, senderId: user.id, body },
    });
    await tx.conversation.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    await notify(tx, [
      {
        userId: recipientId,
        type: "MESSAGE_RECEIVED",
        message: `${user.name} messaged you about ${quote(conversation.listing.title)}: ${shorten(body, 60)}`,
        href: `/me/chats/${id}`,
      },
    ]);
    return created;
  });

  return NextResponse.json(publicMessage(message), { status: 201 });
});
