import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const PER_PAGE = 12;

export type SortKey = "new" | "price-asc" | "price-desc";
export const SORTS: { id: SortKey; label: string }[] = [
  { id: "new", label: "Newest" },
  { id: "price-asc", label: "Price ↑" },
  { id: "price-desc", label: "Price ↓" },
];

export type ListingFilters = {
  q: string;
  category: string;
  zone: string;
  min: number | null;
  max: number | null;
  sort: SortKey;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

export function parseFilters(input: RawParams): ListingFilters {
  const one = (k: string) => {
    const v = input[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const num = (v?: string) => {
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  };
  const sortRaw = one("sort");
  const sort: SortKey =
    sortRaw === "price-asc" || sortRaw === "price-desc" ? sortRaw : "new";

  return {
    q: (one("q") ?? "").trim().slice(0, 80),
    category: one("category") ?? "",
    zone: one("zone") ?? "",
    min: num(one("min")),
    max: num(one("max")),
    sort,
    page: Math.max(1, Math.min(500, Math.floor(Number(one("page")) || 1))),
  };
}

/** Same filter object for the browse page (server) and the API. */
export function buildWhere(f: ListingFilters): Prisma.ListingWhereInput {
  const where: Prisma.ListingWhereInput = {
    status: "AVAILABLE",
    expiresAt: { gt: new Date() },
  };
  if (f.category) where.category = f.category;
  if (f.zone) where.zone = f.zone;
  if (f.min !== null || f.max !== null) {
    where.price = {
      ...(f.min !== null ? { gte: f.min } : {}),
      ...(f.max !== null ? { lte: f.max } : {}),
    };
  }
  if (f.q) {
    where.OR = [
      { title: { contains: f.q, mode: "insensitive" } },
      { description: { contains: f.q, mode: "insensitive" } },
    ];
  }
  return where;
}

const orderByFor = (sort: SortKey): Prisma.ListingOrderByWithRelationInput =>
  sort === "price-asc"
    ? { price: "asc" }
    : sort === "price-desc"
      ? { price: "desc" }
      : { createdAt: "desc" };

export async function findListings(f: ListingFilters) {
  const where = buildWhere(f);
  const [items, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      orderBy: orderByFor(f.sort),
      skip: (f.page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true,
        title: true,
        price: true,
        category: true,
        condition: true,
        zone: true,
        photoType: true,
        createdAt: true,
      },
    }),
    prisma.listing.count({ where }),
  ]);

  return {
    items,
    total,
    page: f.page,
    pages: Math.max(1, Math.ceil(total / PER_PAGE)),
  };
}
