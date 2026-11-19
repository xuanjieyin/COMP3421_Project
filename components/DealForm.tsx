"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DealForm({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    setPending(true);
    setError(null);

    const res = await fetch(`/api/listings/${listingId}/deals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        windowStart: fd.get("windowStart"),
        windowEnd: fd.get("windowEnd"),
        note: fd.get("note") || undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      setError(data?.error?.message ?? "Could not send the request.");
      return;
    }
    form.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-lg border border-neutral-200 p-4">
      <h2 className="text-sm font-semibold">Offer a pickup window</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">From</span>
          <input name="windowStart" type="datetime-local" required className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">To</span>
          <input name="windowEnd" type="datetime-local" required className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Note (optional)</span>
        <input name="note" maxLength={200} placeholder="I can meet at the library entrance." className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
      </label>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <button type="submit" disabled={pending} className="self-start rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60">
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
