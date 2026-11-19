import type { Deal, Listing, Review, User } from "@prisma/client";

/** User fields that are safe to return to the client. */
export function publicUser(u: User) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    score: u.score,
    scoreCount: u.scoreCount,
    suspended: Boolean(u.suspendedAt),
    createdAt: u.createdAt,
  };
}

export function listingSummary(l: Listing) {
  return {
    id: l.id,
    title: l.title,
    price: l.price,
    category: l.category,
    condition: l.condition,
    zone: l.zone,
    status: l.status,
    createdAt: l.createdAt,
    expiresAt: l.expiresAt,
    hasPhoto: Boolean(l.photo),
  };
}

export function publicListing(l: Listing & { seller?: User | null }) {
  return {
    ...listingSummary(l),
    description: l.description,
    seller: l.seller ? { id: l.seller.id, name: l.seller.name, score: l.seller.score, scoreCount: l.seller.scoreCount } : null,
  };
}

export function publicDeal(d: Deal & { review?: Review | null }) {
  return {
    id: d.id,
    listingId: d.listingId,
    buyerId: d.buyerId,
    windowStart: d.windowStart,
    windowEnd: d.windowEnd,
    note: d.note,
    status: d.status,
    createdAt: d.createdAt,
    reviewed: Boolean(d.review),
  };
}
