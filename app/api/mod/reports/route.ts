import { NextResponse } from "next/server";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route(async (req) => {
  await requireModerator();
  const status = new URL(req.url).searchParams.get("status") ?? "OPEN";

  const reports = await prisma.report.findMany({
    where: status === "ALL" ? {} : { status: status as "OPEN" | "ACTIONED" | "DISMISSED" },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: {
      listing: { select: { id: true, title: true, price: true, status: true, sellerId: true } },
      targetUser: { select: { id: true, name: true, email: true, suspendedAt: true } },
      message: {
        select: {
          id: true,
          body: true,
          sender: { select: { id: true, name: true } },
          conversation: {
            select: { id: true, listing: { select: { id: true, title: true } } },
          },
        },
      },
      reporter: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ reports });
});
