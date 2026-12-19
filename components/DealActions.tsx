"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Action = "accept" | "decline" | "complete" | "cancel";

const LABELS: Record<Action, string> = {
  accept: "Accept",
  decline: "Decline",
  complete: "Mark completed",
  cancel: "Cancel deal",
};

export default function DealActions({
  dealId,
  actions,
  labels,
  goToChatOnAccept = false,
}: {
  dealId: string;
  actions: Action[];
  labels?: Partial<Record<Action, string>>;
  goToChatOnAccept?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);

  async function run(action: Action) {
    setBusy(action);
    setError(null);
    const res = await fetch(`/api/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => null);
    setBusy(null);
    if (!res.ok) {
      setError(data?.error?.message ?? "That did not work.");
      return;
    }
    if (goToChatOnAccept && action === "accept" && data?.conversationId) {
      router.push(`/me/chats/${data.conversationId}`);
      return;
    }
    router.refresh();
  }

  if (actions.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            onClick={() => run(action)}
            disabled={busy !== null}
            className={
              action === "complete" || action === "accept"
                ? "rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-60"
                : "rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50 disabled:opacity-60"
            }
          >
            {busy === action ? "…" : (labels?.[action] ?? LABELS[action])}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
