"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ReportForm({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, reason: fd.get("reason") }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      setError(data?.error?.message ?? "Could not send the report.");
      return;
    }
    setDone(true);
    router.refresh();
  }

  if (done) {
    return <p className="mt-2 text-xs text-neutral-600">Thanks — a moderator will review it.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="mt-2 flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">What is wrong?</span>
        <input name="reason" required minLength={5} maxLength={300} className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm" />
      </label>
      <button type="submit" disabled={pending} className="self-start rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50 disabled:opacity-60">
        {pending ? "Sending…" : "Send report"}
      </button>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </form>
  );
}
