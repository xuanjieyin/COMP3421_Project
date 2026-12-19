import Link from "next/link";
import { redirect } from "next/navigation";
import ModActions from "@/components/ModActions";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ModerationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "MODERATOR") redirect("/");

  const reports = await prisma.report.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    take: 100,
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
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Moderation queue</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {reports.length} open report{reports.length === 1 ? "" : "s"}.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center">
          <p className="text-sm text-neutral-600">The queue is empty.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((report) => (
            <li key={report.id} className="rounded-lg border border-neutral-200 p-4">
              {report.listing && (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link href={`/listings/${report.listing.id}`} className="font-medium hover:underline">
                    {report.listing.title}
                  </Link>
                  <span className="text-sm text-neutral-600">HK${report.listing.price}</span>
                  <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-xs">
                    {report.listing.status.toLowerCase()}
                  </span>
                </div>
              )}
              {report.targetUser && (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link href={`/u/${report.targetUser.id}`} className="font-medium hover:underline">
                    {report.targetUser.name}
                  </Link>
                  <span className="text-sm text-neutral-600">{report.targetUser.email}</span>
                  <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-xs">
                    {report.targetUser.suspendedAt ? "suspended" : "active"}
                  </span>
                </div>
              )}
              {report.message && (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link
                    href={`/listings/${report.message.conversation.listing.id}`}
                    className="font-medium hover:underline"
                  >
                    {report.message.conversation.listing.title}
                  </Link>
                  <span className="text-sm text-neutral-600">
                    message from {report.message.sender.name}
                  </span>
                </div>
              )}
              {report.message && (
                <p className="mt-2 rounded-md bg-neutral-50 p-2 text-sm text-neutral-700">
                  “{report.message.body}”
                </p>
              )}
              <p className="mt-2 text-sm text-neutral-700">“{report.reason}”</p>
              <p className="mt-1 text-xs text-neutral-500">
                reported by {report.reporter.name} · {report.createdAt.toLocaleString()}
              </p>
              <div className="mt-3 flex flex-wrap items-start gap-3">
                <ModActions
                  reportId={report.id}
                  target={report.listing ? "listing" : report.targetUser ? "user" : "message"}
                />
                <Link
                  href={`/reports/${report.id}`}
                  className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
                >
                  Open report thread
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
