import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ModActions from "@/components/ModActions";
import ReportThread from "@/components/ReportThread";
import { getCurrentUser } from "@/lib/auth";
import { findReportForViewer } from "@/lib/reports";

export const dynamic = "force-dynamic";

export const metadata = { title: "Report — Campus Swap" };

type PageProps = { params: Promise<{ id: string }> };

const STATUS_STYLE: Record<string, string> = {
  OPEN: "border-amber-300 bg-amber-50 text-amber-800",
  ACTIONED: "border-emerald-300 bg-emerald-50 text-emerald-800",
  DISMISSED: "border-neutral-300 bg-neutral-50 text-neutral-600",
};

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/reports/${id}`);

  const report = await findReportForViewer(id, user);
  if (!report) notFound();

  const target = report.listing ? "listing" : report.targetUser ? "user" : "message";
  const backHref = user.role === "MODERATOR" ? "/mod" : "/";
  const backLabel = user.role === "MODERATOR" ? "← Moderation queue" : "← Back to browse";

  return (
    <div className="flex flex-col gap-4">
      <Link href={backHref} className="text-sm text-neutral-600 hover:underline">
        {backLabel}
      </Link>

      <div className="rounded-lg border border-neutral-200 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight">Report</h1>
          <span
            className={`rounded-full border px-2 py-0.5 text-xs ${STATUS_STYLE[report.status] ?? STATUS_STYLE.DISMISSED}`}
          >
            {report.status.toLowerCase()}
          </span>
        </div>

        {report.listing && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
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
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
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
          <>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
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
            <p className="mt-2 rounded-md bg-neutral-50 p-2 text-sm text-neutral-700">
              “{report.message.body}”
            </p>
          </>
        )}

        <p className="mt-2 text-sm text-neutral-700">“{report.reason}”</p>
        <p className="mt-1 text-xs text-neutral-500">
          reported by {report.reporter.name} · {report.createdAt.toLocaleString()}
        </p>

        {user.role === "MODERATOR" && report.status === "OPEN" && (
          <div className="mt-3">
            <ModActions reportId={report.id} target={target} />
          </div>
        )}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Report thread
        </h2>
        <ReportThread
          reportId={report.id}
          currentUserId={user.id}
          initialMessages={report.messages.map((m) => ({
            id: m.id,
            senderId: m.senderId,
            senderName: m.sender.name,
            senderRole: m.sender.role,
            body: m.body,
            createdAt: m.createdAt.toISOString(),
          }))}
        />
      </section>
    </div>
  );
}
