"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ModUserActions({
  userId,
  suspended,
}: {
  userId: string;
  suspended: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function run(action: "suspend" | "restore") {
    const cleaned = reason.trim();
    if (action === "suspend" && cleaned.length < 3) {
      setError("Give a reason for suspending this account.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/mod/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason: cleaned || undefined }),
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
        <span className="text-xs font-medium text-neutral-600">
          {suspended ? "Reason (optional)" : "Reason (shown to the user)"}
        </span>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          placeholder={suspended ? "Why is the account being restored?" : "Why is this account being suspended?"}
          className="w-full max-w-md rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
        />
      </label>
      <button
        type="button"
        onClick={() => run(suspended ? "restore" : "suspend")}
        disabled={busy}
        className={
          suspended
            ? "self-start rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50 disabled:opacity-60"
            : "self-start rounded-md bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-800 disabled:opacity-60"
        }
      >
        {busy ? "…" : suspended ? "Restore account" : "Suspend account"}
      </button>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
