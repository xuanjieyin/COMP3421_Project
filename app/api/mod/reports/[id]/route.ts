import { NextResponse } from "next/server";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { modActionInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const moderator = await requireModerator();
  const { action } = modActionInput.parse(await readJson(req));

  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) throw new HttpError(404, "NOT_FOUND", "That report does not exist.");
  if (report.status !== "OPEN") {
    throw new HttpError(409, "ALREADY_HANDLED", "This report has already been handled.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (action === "remove") {
      await tx.listing.update({
        where: { id: report.listingId },
        data: { status: "REMOVED" },
      });
    }
    return tx.report.update({
      where: { id },
      data: { status: action === "remove" ? "ACTIONED" : "DISMISSED" },
    });
  });

  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    handledBy: moderator.id,
  });
});
