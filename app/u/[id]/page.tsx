import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function ProfilePage({ params }: PageProps) {
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      received: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { author: { select: { name: true } } },
      },
      _count: { select: { listings: true } },
    },
  });
  if (!user) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {user.scoreCount > 0
            ? `${user.score.toFixed(1)} ★ · ${user.scoreCount} rating${user.scoreCount === 1 ? "" : "s"}`
            : "No ratings yet"}
          {" · "}
          {user._count.listings} listing{user._count.listings === 1 ? "" : "s"}
        </p>
      </div>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Reviews</h2>
        {user.received.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">Nothing yet — this member has not completed a deal.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {user.received.map((review) => (
              <li key={review.id} className="rounded-lg border border-neutral-200 p-3 text-sm">
                <p className="font-medium">
                  {"★".repeat(review.rating)}
                  <span className="text-neutral-400">{"★".repeat(5 - review.rating)}</span>
                  <span className="ml-2 text-xs font-normal text-neutral-500">by {review.author.name}</span>
                </p>
                {review.comment && <p className="mt-1 text-neutral-700">{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/" className="text-sm text-neutral-600 hover:underline">
        ← Back to browse
      </Link>
    </div>
  );
}
