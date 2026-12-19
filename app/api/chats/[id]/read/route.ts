import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { conversationForUser } from "@/lib/chat";
import { prisma } from "@/lib/db";
import { route } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  await conversationForUser(id, user.id);

  const result = await prisma.message.updateMany({
    where: { conversationId: id, senderId: { not: user.id }, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ updated: result.count });
});
