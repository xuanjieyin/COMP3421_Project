"use client";

import { useEffect, useRef, useState } from "react";
import { timeAgo } from "@/lib/dates";

export type ReportMessageView = {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  body: string;
  createdAt: string;
};

const POLL_MS = 2500;

function sameMessages(a: ReportMessageView[], b: ReportMessageView[]) {
  return a.length === b.length && a.every((m, i) => m.id === b[i].id && m.body === b[i].body);
}

export default function ReportThread({
  reportId,
  currentUserId,
  initialMessages,
}: {
  reportId: string;
  currentUserId: string;
  initialMessages: ReportMessageView[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      const res = await fetch(`/api/reports/${reportId}/messages`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (cancelled || !Array.isArray(data?.messages)) return;
      const next = data.messages as ReportMessageView[];
      setMessages((prev) => (sameMessages(prev, next) ? prev : next));
    }

    const timer = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [reportId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;

    setSending(true);
    setError(null);
    const res = await fetch(`/api/reports/${reportId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text }),
    });
    const data = await res.json().catch(() => null);
    setSending(false);
    if (!res.ok) {
      setError(data?.error?.message ?? "Could not send the message.");
      return;
    }
    setBody("");
    const created = data as ReportMessageView;
    setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white">
      <div
        role="log"
        aria-label="Report thread"
        aria-live="polite"
        className="flex max-h-[50vh] min-h-32 flex-col gap-2 overflow-y-auto p-4"
      >
        {messages.length === 0 ? (
          <p className="m-auto text-sm text-neutral-500">
            No replies yet. Ask a moderator a question or add more details.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUserId;
            return (
              <div key={m.id} className={`flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
                <p className="text-[11px] text-neutral-500">
                  {m.senderName}
                  {m.senderRole === "MODERATOR" && " · Moderator"}
                </p>
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                    mine ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-800"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={`mt-1 text-[10px] ${mine ? "text-neutral-300" : "text-neutral-500"}`}>
                    {timeAgo(new Date(m.createdAt))}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-2 border-t border-neutral-200 p-3">
        <label className="flex-1">
          <span className="sr-only">Reply</span>
          <input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write a reply…"
            maxLength={1000}
            autoComplete="off"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={sending || body.trim().length === 0}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
        >
          {sending ? "Sending…" : "Reply"}
        </button>
      </form>
      {error && (
        <p role="alert" className="px-3 pb-3 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
