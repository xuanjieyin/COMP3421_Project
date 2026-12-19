"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SellerSpotMap from "@/components/SellerSpotMap";
import SpotManager from "@/components/SpotManager";
import { CATEGORIES, CONDITIONS, MAX_PHOTO_BYTES } from "@/lib/constants";

type Spot = { id: string; label: string; lat: number; lng: number };

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

export default function NewListingForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [spots, setSpots] = useState<Spot[] | null>(null);
  const [showSpotManager, setShowSpotManager] = useState(false);

  // Pickup spots live on the seller's profile, so the form only shows them.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/me/spots")
      .then(async (res) => {
        if (cancelled) return;
        const data = await res.json().catch(() => null);
        setSpots(data?.spots ?? []);
      })
      .catch(() => {
        if (!cancelled) setSpots([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreview(null);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("Photos must be 2 MB or smaller.");
      setPreview(null);
      event.target.value = "";
      return;
    }
    readAsDataUrl(file)
      .then((dataUrl) => {
        setPreview(dataUrl);
        setError(null);
      })
      .catch(() => setError("Could not read that photo. Try another file."));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const file = fd.get("photo");
    // Read the chosen file at submit time so a fast click cannot beat the preview.
    if (!(file instanceof File) || file.size === 0) {
      setError("Add a photo of the item.");
      return;
    }
    setPending(true);
    setError(null);

    let photo: string;
    try {
      photo = await readAsDataUrl(file);
    } catch {
      setPending(false);
      setError("Could not read that photo. Try another file.");
      return;
    }

    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: fd.get("title"),
        description: fd.get("description"),
        price: Number(fd.get("price")),
        category: fd.get("category"),
        condition: fd.get("condition"),
        photo,
      }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      setError(data?.error?.message ?? "Could not publish the listing.");
      return;
    }
    router.push(`/listings/${data.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">Sell something</h1>
      <p className="mt-1 text-sm text-neutral-600">
        One photo (required), a real price, and your saved pickup spots.
      </p>

      <section className="mt-6 flex flex-col gap-2 rounded-lg border border-neutral-200 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-medium">Preferred meetup locations</span>
          <button
            type="button"
            onClick={() => setShowSpotManager((open) => !open)}
            className="text-xs font-medium underline"
          >
            {showSpotManager ? "Done" : "Manage locations"}
          </button>
        </div>
        {spots === null ? (
          <p className="text-xs text-neutral-500">Loading your meetup locations…</p>
        ) : spots.length > 0 ? (
          <>
            <p className="text-xs text-neutral-600">
              Buyers will see these on your listing and can suggest a different campus point.
            </p>
            {!showSpotManager && (
              <SellerSpotMap
                spots={spots}
                label="Your preferred meetup locations"
                heightClassName="h-64"
              />
            )}
          </>
        ) : (
          <p className="text-xs text-neutral-600">
            You have no preferred meetup locations yet.{" "}
            <button
              type="button"
              onClick={() => setShowSpotManager(true)}
              className="underline"
            >
              Add one
            </button>{" "}
            so buyers know where to meet you.
          </p>
        )}
        {showSpotManager && spots !== null && (
          <div className="mt-2 border-t border-neutral-100 pt-3">
            <SpotManager initial={spots} onChange={setSpots} />
          </div>
        )}
      </section>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Title</span>
          <input name="title" required minLength={3} maxLength={80} placeholder="Calculus textbook, 8th edition" className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Description</span>
          <textarea name="description" required minLength={10} maxLength={2000} rows={4} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Price (HK$)</span>
            <input name="price" type="number" required min={0} max={200000} step={1} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Category</span>
            <select name="category" required className="rounded-md border border-neutral-300 px-3 py-2 text-sm">
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Condition</span>
            <select name="condition" required className="rounded-md border border-neutral-300 px-3 py-2 text-sm">
              {CONDITIONS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Photo, required (PNG, JPEG or WebP, ≤ 2 MB)</span>
          <input name="photo" type="file" accept="image/png,image/jpeg,image/webp" required onChange={onPhoto} className="text-sm" />
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Selected photo preview" className="mt-2 max-h-48 w-auto rounded-md border border-neutral-200 object-contain" />
          )}
        </label>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={pending} className="self-start rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60">
          {pending ? "Publishing…" : "Publish"}
        </button>
      </form>
    </div>
  );
}
