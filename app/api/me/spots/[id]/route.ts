import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { spotPatch } from "@/lib/schemas";
import { publicSpot } from "@/lib/serialize";

type Ctx = { params: Promise<{ id: string }> };

async function ownSpot(id: string, userId: string) {
  const spot = await prisma.pickupSpot.findUnique({ where: { id } });
  if (!spot) throw new HttpError(404, "NOT_FOUND", "That meetup location does not exist.");
  if (spot.userId !== userId) throw new HttpError(403, "FORBIDDEN", "This is not your spot.");
  return spot;
}

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  await ownSpot(id, user.id);

  const data = spotPatch.parse(await readJson(req));
  const spot = await prisma.pickupSpot.update({ where: { id }, data });
  return NextResponse.json(publicSpot(spot));
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireStudent();
  await ownSpot(id, user.id);
  await prisma.pickupSpot.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
});
