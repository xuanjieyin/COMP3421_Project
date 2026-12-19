import { prisma } from "./db";

export async function findReportForViewer(
  id: string,
  viewer: { id: string; role: string },
) {
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      listing: { select: { id: true, title: true, price: true, status: true } },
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
      messages: {
        orderBy: { createdAt: "asc" },
        take: 200,
        include: { sender: { select: { id: true, name: true, role: true } } },
      },
    },
  });
  if (!report) return null;
  if (viewer.role !== "MODERATOR" && report.reporterId !== viewer.id) return null;
  return report;
}
