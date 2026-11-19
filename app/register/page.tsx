"use client";

import Link from "next/link";
import { useState } from "react";

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    setFieldErrors({});

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: fd.get("email"),
        name: fd.get("name"),
        password: fd.get("password"),
      }),
    });
    const data = await res.json().catch(() => null);
    setPending(false);

    if (!res.ok) {
      const fields = data?.error?.fields as { path: string; message: string }[] | undefined;
      if (fields) {
        setFieldErrors(Object.fromEntries(fields.map((f) => [f.path, f.message])));
      }
      setError(data?.error?.message ?? "Could not create the account.");
      return;
    }
    // Full reload so the nav bar picks up the new session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-1 text-sm text-neutral-600">
        PolyU students only — you need an <span className="font-mono text-xs">@connect.polyu.hk</span> address.
        Already registered? <Link href="/login" className="underline">Sign in</Link>.
      </p>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Your name</span>
          <input name="name" required minLength={2} maxLength={40} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          {fieldErrors.name && <span className="text-xs text-red-700">{fieldErrors.name}</span>}
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">PolyU email</span>
          <input name="email" type="email" required placeholder="you@connect.polyu.hk" className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          {fieldErrors.email && <span className="text-xs text-red-700">{fieldErrors.email}</span>}
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Password</span>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          {fieldErrors.password && <span className="text-xs text-red-700">{fieldErrors.password}</span>}
        </label>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={pending} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60">
          {pending ? "Creating…" : "Create account"}
        </button>
      </form>
    </div>
  );
}
