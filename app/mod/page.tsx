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
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <Link href={`/listings/${report.listing.id}`} className="font-medium hover:underline">
                  {report.listing.title}
                </Link>
                <span className="text-sm text-neutral-600">HK${report.listing.price}</span>
                <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-xs">
                  {report.listing.status.toLowerCase()}
                </span>
              </div>
              <p className="mt-2 text-sm text-neutral-700">“{report.reason}”</p>
              <p className="mt-1 text-xs text-neutral-500">
                reported by {report.reporter.name} · {report.createdAt.toLocaleString()}
              </p>
              <div className="mt-3">
                <ModActions reportId={report.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
