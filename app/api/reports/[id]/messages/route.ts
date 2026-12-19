import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { notify, notifyModerators, shorten } from "@/lib/notifications";
import { findReportForViewer } from "@/lib/reports";
import { messageInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  const report = await findReportForViewer(id, user);
  if (!report) throw new HttpError(404, "NOT_FOUND", "That report does not exist.");
  return NextResponse.json({
    messages: report.messages.map(publicReportMessage),
  });
});

export const POST = route(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  const report = await findReportForViewer(id, user);
  if (!report) throw new HttpError(404, "NOT_FOUND", "That report does not exist.");
  const { body } = messageInput.parse(await readJson(req));

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.reportMessage.create({
      data: { reportId: id, senderId: user.id, body },
      include: { sender: { select: { id: true, name: true, role: true } } },
    });

    if (user.role === "MODERATOR") {
      if (report.reporterId !== user.id) {
        await notify(tx, [
          {
            userId: report.reporterId,
            type: "REPORT_MESSAGE",
            message: `A moderator replied to your report: ${shorten(body)}`,
            href: `/reports/${id}`,
          },
        ]);
      }
    } else {
      await notifyModerators(tx, {
        type: "REPORT_MESSAGE",
        message: `${user.name} replied on a report: ${shorten(body)}`,
        href: `/reports/${id}`,
      });
    }

    return created;
  });

  return NextResponse.json(publicReportMessage(message), { status: 201 });
});

function publicReportMessage(m: {
  id: string;
  senderId: string;
  body: string;
  createdAt: Date;
  sender: { name: string; role: string };
}) {
  return {
    id: m.id,
    senderId: m.senderId,
    senderName: m.sender.name,
    senderRole: m.sender.role,
    body: m.body,
    createdAt: m.createdAt,
  };
}
