"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type ReportTarget =
  | { type: "listing"; id: string }
  | { type: "user"; id: string }
  | { type: "message"; id: string };

const KEY = {
  listing: "listingId",
  user: "targetUserId",
  message: "messageId",
} as const;

const DONE: Record<ReportTarget["type"], string> = {
  listing: "Thanks — a moderator will review this listing.",
  user: "Thanks — a moderator will review this account.",
  message: "Thanks — a moderator will review this message.",
};

export default function ReportForm({ target }: { target: ReportTarget }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: fd.get("reason"), [KEY[target.type]]: target.id }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      setError(data?.error?.message ?? "Could not send the report.");
      return;
    }
    setReportId(data.id);
    router.refresh();
  }

  if (reportId) {
    return (
      <p className="mt-2 text-xs text-neutral-600">
        {DONE[target.type]}{" "}
        <Link href={`/reports/${reportId}`} className="font-medium underline">
          View report
        </Link>
      </p>
    );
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
