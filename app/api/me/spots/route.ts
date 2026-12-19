import { NextResponse } from "next/server";
import { requireStudent, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { lockUserForUpdate } from "@/lib/locks";
import { spotInput } from "@/lib/schemas";
import { publicSpot } from "@/lib/serialize";

const MAX_SPOTS = 8;

export const GET = route(async () => {
  const user = await requireUser();
  const spots = await prisma.pickupSpot.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ spots: spots.map(publicSpot) });
});

export const POST = route(async (req) => {
  const user = await requireStudent();
  const data = spotInput.parse(await readJson(req));

  const spot = await prisma.$transaction(async (tx) => {
    await lockUserForUpdate(tx, user.id);

    const count = await tx.pickupSpot.count({ where: { userId: user.id } });
    if (count >= MAX_SPOTS) {
      throw new HttpError(400, "TOO_MANY_SPOTS", `Keep at most ${MAX_SPOTS} preferred meetup locations.`);
    }

    return tx.pickupSpot.create({
      data: { userId: user.id, label: data.label, lat: data.lat, lng: data.lng },
    });
  });
  return NextResponse.json(publicSpot(spot), { status: 201 });
});
