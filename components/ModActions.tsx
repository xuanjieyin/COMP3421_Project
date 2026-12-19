"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const REMOVE_LABEL = {
  listing: "Remove listing",
  user: "Suspend user",
  message: "Remove message",
} as const;

export default function ModActions({
  reportId,
  target,
}: {
  reportId: string;
  target: keyof typeof REMOVE_LABEL;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function run(action: "remove" | "dismiss") {
    const cleaned = reason.trim();
    if (action === "remove" && cleaned.length < 3) {
      setError("Give a reason for removing this.");
      return;
    }
    setBusy(action);
    setError(null);
    const res = await fetch(`/api/mod/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason: cleaned || undefined }),
    });
    const data = await res.json().catch(() => null);
    setBusy(null);
    if (!res.ok) {
      setError(data?.error?.message ?? "That did not work.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Reason (shown to the user)</span>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          placeholder="Why is this being actioned?"
          className="w-full max-w-md rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => run("remove")}
          disabled={busy !== null}
          className="rounded-md bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-800 disabled:opacity-60"
        >
          {busy === "remove" ? "…" : REMOVE_LABEL[target]}
        </button>
        <button
          type="button"
          onClick={() => run("dismiss")}
          disabled={busy !== null}
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50 disabled:opacity-60"
        >
          {busy === "dismiss" ? "…" : "Dismiss"}
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
