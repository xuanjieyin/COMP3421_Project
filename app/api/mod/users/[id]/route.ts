import { NextResponse } from "next/server";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { notify, withReason } from "@/lib/notifications";
import { userActionInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const moderator = await requireModerator();
  const { action, reason } = userActionInput.parse(await readJson(req));

  if (action === "suspend" && !reason) {
    throw new HttpError(400, "REASON_REQUIRED", "Give a reason for suspending this account.");
  }
  if (id === moderator.id) {
    throw new HttpError(400, "SELF", "You cannot suspend yourself.");
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, "NOT_FOUND", "That user does not exist.");

  const updated = await prisma.$transaction(async (tx) => {
    const changed = await tx.user.updateMany({
      where: {
        id,
        ...(action === "suspend" ? { suspendedAt: null } : { suspendedAt: { not: null } }),
      },
      data: { suspendedAt: action === "suspend" ? new Date() : null },
    });

    if (changed.count === 1) {
      await notify(tx, [
        {
          userId: id,
          type: action === "suspend" ? "ACCOUNT_SUSPENDED" : "ACCOUNT_REINSTATED",
          message:
            action === "suspend"
              ? withReason(
                  "A moderator suspended your account. You cannot make offers or post listings while it is suspended.",
                  reason,
                )
              : withReason("A moderator restored your account.", reason),
          href: action === "suspend" ? null : `/u/${id}`,
        },
      ]);
    }

    return tx.user.findUniqueOrThrow({ where: { id } });
  });

  return NextResponse.json({ id: updated.id, suspended: Boolean(updated.suspendedAt) });
});
