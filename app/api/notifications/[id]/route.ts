import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { route } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** Mark one notification as read. Reading an already-read one is a no-op. */
export const PATCH = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();

  const result = await prisma.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ updated: result.count });
});
