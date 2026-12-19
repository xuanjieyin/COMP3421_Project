"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ModListingActions({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function remove() {
    const cleaned = reason.trim();
    if (cleaned.length < 3) {
      setError("Give a reason for removing this listing.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/mod/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: cleaned }),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setError(data?.error?.message ?? "That did not work.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Reason (shown to the seller)</span>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          placeholder="Why is this listing being removed?"
          className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
        />
      </label>
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="self-start rounded-md bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-800 disabled:opacity-60"
      >
        {busy ? "Removing…" : "Remove listing"}
      </button>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
