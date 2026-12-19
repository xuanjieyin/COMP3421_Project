"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const CLASS =
  "inline-flex w-full items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium hover:bg-neutral-50 disabled:opacity-60";

export default function StartChatButton({
  listingId,
  conversationId,
}: {
  listingId: string;
  conversationId?: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (conversationId) {
    return (
      <Link href={`/me/chats/${conversationId}`} className={CLASS}>
        <MessageCircle className="h-4 w-4" aria-hidden />
        Open chat with seller
      </Link>
    );
  }

  async function start() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setBusy(false);
      setError(data?.error?.message ?? "Could not open the chat.");
      return;
    }
    router.push(`/me/chats/${data.id}`);
  }

  return (
    <div className="flex flex-col gap-1">
      <button type="button" onClick={start} disabled={busy} className={CLASS}>
        <MessageCircle className="h-4 w-4" aria-hidden />
        {busy ? "Opening…" : "Message seller"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
