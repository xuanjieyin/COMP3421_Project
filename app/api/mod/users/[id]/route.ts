import { NextResponse } from "next/server";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { userActionInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const moderator = await requireModerator();
  const { action } = userActionInput.parse(await readJson(req));

  if (id === moderator.id) {
    throw new HttpError(400, "SELF", "You cannot suspend yourself.");
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, "NOT_FOUND", "That user does not exist.");

  const updated = await prisma.user.update({
    where: { id },
    data: { suspendedAt: action === "suspend" ? new Date() : null },
  });

  return NextResponse.json({ id: updated.id, suspended: Boolean(updated.suspendedAt) });
});
