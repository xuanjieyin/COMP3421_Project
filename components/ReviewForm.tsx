"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ReviewForm({ dealId }: { dealId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const res = await fetch(`/api/deals/${dealId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rating: Number(fd.get("rating")),
        comment: fd.get("comment") || undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);
    if (!res.ok) {
      setError(data?.error?.message ?? "Could not save the rating.");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-2 flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Rating</span>
        <select name="rating" defaultValue="5" className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm">
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? "star" : "stars"}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-40 flex-1 flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Comment (optional)</span>
        <input name="comment" maxLength={500} className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm" />
      </label>
      <button type="submit" disabled={pending} className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-60">
        {pending ? "Saving…" : "Rate"}
      </button>
      {error && <p role="alert" className="w-full text-xs text-red-700">{error}</p>}
    </form>
  );
}
