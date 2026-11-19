import Link from "next/link";
import ListingCard from "@/components/ListingCard";
import { CATEGORIES, CONDITIONS, ZONES } from "@/lib/constants";
import { findListings, parseFilters, SORTS } from "@/lib/listings";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function pageHref(filters: Record<string, string | number | null>, page: number) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== null && v !== "" && v !== undefined) sp.set(k, String(v));
  }
  sp.set("page", String(page));
  return `/?${sp.toString()}`;
}

export default async function BrowsePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const { items, total, page, pages } = await findListings(filters);

  const keep = {
    q: filters.q,
    category: filters.category,
    zone: filters.zone,
    min: filters.min,
    max: filters.max,
    sort: filters.sort,
  };

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-2xl font-bold tracking-tight">Buy and sell on campus</h1>
        <p className="mt-1 text-sm text-neutral-600">
          PolyU students only. Every listing was posted by a verified{" "}
          <span className="font-mono text-xs">@connect.polyu.hk</span> account.
        </p>
      </section>

      {/* Filters are a plain GET form: works without JS, shareable in the URL. */}
      <form method="get" action="/" className="grid gap-3 rounded-lg border border-neutral-200 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-2">
          <span className="text-xs font-medium text-neutral-600">Search</span>
          <input
            name="q"
            defaultValue={filters.q}
            placeholder="Textbook, laptop, kettle…"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">Category</span>
          <select name="category" defaultValue={filters.category} className="rounded-md border border-neutral-300 px-3 py-2 text-sm">
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">Meet at</span>
          <select name="zone" defaultValue={filters.zone} className="rounded-md border border-neutral-300 px-3 py-2 text-sm">
            <option value="">Anywhere</option>
            {ZONES.map((z) => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">Min HK$</span>
          <input name="min" type="number" min={0} defaultValue={filters.min ?? ""} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">Max HK$</span>
          <input name="max" type="number" min={0} defaultValue={filters.max ?? ""} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">Sort</span>
          <select name="sort" defaultValue={filters.sort} className="rounded-md border border-neutral-300 px-3 py-2 text-sm">
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
          <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
            Apply filters
          </button>
          <Link href="/" className="rounded-md border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-50">
            Reset
          </Link>
          <span className="ml-auto self-center text-xs text-neutral-500">{total} listing{total === 1 ? "" : "s"}</span>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center">
          <p className="text-sm text-neutral-600">Nothing matches those filters yet.</p>
          <Link href="/" className="mt-2 inline-block text-sm font-medium underline">
            Clear the filters
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((l) => (
            <ListingCard
              key={l.id}
              id={l.id}
              title={l.title}
              price={l.price}
              category={l.category}
              condition={l.condition}
              zone={l.zone}
              hasPhoto={Boolean(l.photoType)}
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && (
            <Link href={pageHref(keep, page - 1)} className="rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
              Previous
            </Link>
          )}
          <span className="text-neutral-500">Page {page} of {pages}</span>
          {page < pages && (
            <Link href={pageHref(keep, page + 1)} className="rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
