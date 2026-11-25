"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import CampusMapView, { type Picked } from "@/components/CampusMapView";
import { describePickup } from "@/lib/campus/place";

type Spot = { id: string; label: string; lat: number; lng: number };

export default function DealForm({ listingId, spots = [] }: { listingId: string; spots?: Spot[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [pick, setPick] = useState<Picked | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pick) {
      setError("Click the map to choose where you want to meet.");
      return;
    }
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
        pickupLat: pick.lat,
        pickupLng: pick.lng,
      }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      setError(data?.error?.message ?? "Could not send the request.");
      return;
    }
    form.reset();
    router.push(`/listings/${listingId}`);
    router.refresh();
  }

  // The seller's spots are suggestions only: they are numbered red pins, and the
  // buyer is free to click anywhere else on the map.
  const markers = spots.map((spot, index) => ({
    id: spot.id,
    lat: spot.lat,
    lng: spot.lng,
    label: String(index + 1),
    active: true,
  }));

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

      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Where you want to meet</span>
        <CampusMapView
          markers={markers}
          pick={pick ? { lat: pick.lat, lng: pick.lng } : null}
          onPick={(point) => {
            setPick(point);
            setError(null);
          }}
          heightClassName="h-72"
          label="Pick a meeting point for your offer"
          hint="Click anywhere on the map to choose your meeting point"
        />
        <p className="text-xs text-neutral-600" aria-live="polite">
          {pick ? `Your meeting point: ${describePickup(pick.lat, pick.lng)}` : "No meeting point chosen yet."}
        </p>
        {spots.length > 0 && (
          <p className="text-xs text-neutral-500">
            Red pins are {spots.length === 1 ? "the seller's preferred spot" : "the seller's preferred spots"}:{" "}
            {spots.map((spot, index) => `${index + 1}. ${spot.label}`).join(" · ")}
          </p>
        )}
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
