"use client";

import { useState } from "react";
import CampusMapView, { type MapMarker, type Picked } from "@/components/CampusMapView";
import { nearestPlace } from "@/lib/campus/place";

export type Spot = { id: string; label: string; lat: number; lng: number };

type Draft = { lat: number; lng: number };

export default function SpotManager({ initial }: { initial: Spot[] }) {
  const [spots, setSpots] = useState<Spot[]>(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function choosePoint(picked: Picked) {
    setDraft({ lat: picked.lat, lng: picked.lng });
    setError(null);
  }

  function draftLabel(at: Draft) {
    return nearestPlace(at.lat, at.lng)?.place.name ?? "Campus spot";
  }

  async function call(input: RequestInfo, init: RequestInit) {
    setBusy(true);
    setError(null);
    const res = await fetch(input, init);
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setError(data?.error?.message ?? "Could not save the pickup spot.");
      return null;
    }
    return data;
  }

  async function addSpot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const form = event.currentTarget;
    const label = String(new FormData(form).get("label") ?? "").trim();
    const spot = await call("/api/me/spots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, lat: draft.lat, lng: draft.lng }),
    });
    if (!spot) return;
    setSpots((previous) => [...previous, spot]);
    setDraft(null);
  }

  async function renameSpot(id: string, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = String(new FormData(event.currentTarget).get("label") ?? "").trim();
    const spot = await call(`/api/me/spots/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
    if (!spot) return;
    setSpots((previous) => previous.map((s) => (s.id === id ? spot : s)));
  }

  async function removeSpot(id: string) {
    const res = await fetch(`/api/me/spots/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not remove the pickup spot.");
      return;
    }
    setSpots((previous) => previous.filter((s) => s.id !== id));
  }

  const markers: MapMarker[] = spots.map((spot) => ({
    id: spot.id,
    lat: spot.lat,
    lng: spot.lng,
    label: spot.label,
  }));

  return (
    <div className="flex flex-col gap-4">
      <CampusMapView
        markers={markers}
        pick={draft ? { ...draft, label: draftLabel(draft) } : null}
        onPick={choosePoint}
        heightClassName="h-80"
        hint="Click anywhere on the map to add a pickup spot"
        label="Map for adding pickup spots"
      />

      {draft ? (
        <form onSubmit={addSpot} className="flex flex-wrap items-end gap-2 rounded-lg border border-neutral-200 p-3">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-xs font-medium text-neutral-600">Name this spot</span>
            <input
              name="label"
              required
              minLength={2}
              maxLength={60}
              defaultValue={draftLabel(draft)}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            Add spot
          </button>
          <button
            type="button"
            onClick={() => setDraft(null)}
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-50"
          >
            Cancel
          </button>
        </form>
      ) : (
        <p className="text-xs text-neutral-500">
          Click the map to drop a new spot, then give it a name buyers will recognise.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {spots.length === 0 ? (
        <p className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600">
          No pickup spots yet. Buyers see these on every listing you post.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {spots.map((spot) => (
            <li key={spot.id} className="rounded-lg border border-neutral-200 p-3">
              <form onSubmit={(event) => renameSpot(spot.id, event)} className="flex flex-wrap items-center gap-2">
                <input
                  name="label"
                  defaultValue={spot.label}
                  required
                  minLength={2}
                  maxLength={60}
                  aria-label={`Name of ${spot.label}`}
                  className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
                />
                <button type="submit" disabled={busy} className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => removeSpot(spot.id)}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
