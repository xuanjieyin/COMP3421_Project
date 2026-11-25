"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, CONDITIONS, MAX_PHOTO_BYTES } from "@/lib/constants";

type Props = {
  listing: {
    id: string;
    title: string;
    description: string;
    price: number;
    category: string;
    condition: string;
    hasPhoto: boolean;
  };
};

export default function ListingEditForm({ listing }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPhoto(null);
      setPreview(null);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("Photos must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setPhoto(dataUrl);
      setPreview(dataUrl);
      setError(null);
    };
    reader.readAsDataURL(file);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const res = await fetch(`/api/listings/${listing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: fd.get("title"),
        description: fd.get("description"),
        price: Number(fd.get("price")),
        category: fd.get("category"),
        condition: fd.get("condition"),
        ...(photo ? { photo } : {}),
      }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      setError(data?.error?.message ?? "Could not save the changes.");
      return;
    }
    router.push(`/listings/${listing.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Title</span>
        <input
          name="title"
          required
          minLength={3}
          maxLength={80}
          defaultValue={listing.title}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Description</span>
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          defaultValue={listing.description}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Price (HK$)</span>
          <input
            name="price"
            type="number"
            required
            min={0}
            max={200000}
            step={1}
            defaultValue={listing.price}
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Category</span>
          <select
            name="category"
            required
            defaultValue={listing.category}
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Condition</span>
          <select
            name="condition"
            required
            defaultValue={listing.condition}
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
          >
            {CONDITIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">
          Replace photo (PNG, JPEG or WebP, ≤ 2 MB)
        </span>
        <input name="photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={onPhoto} className="text-sm" />
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="New photo preview" className="mt-2 max-h-48 w-auto rounded-md border border-neutral-200 object-contain" />
        ) : listing.hasPhoto ? (
          <span className="text-xs text-neutral-500">Leave empty to keep the current photo.</span>
        ) : null}
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <Link href={`/listings/${listing.id}`} className="text-sm text-neutral-600 hover:underline">
          Back to the listing
        </Link>
      </div>
    </form>
  );
}
