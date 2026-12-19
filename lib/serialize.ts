import type { Deal, Listing, Message, PickupSpot, Review, User } from "@prisma/client";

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

export function publicSpot(s: PickupSpot) {
  return { id: s.id, label: s.label, lat: s.lat, lng: s.lng };
}

export function listingSummary(l: Listing) {
  return {
    id: l.id,
    title: l.title,
    price: l.price,
    category: l.category,
    condition: l.condition,
    status: l.status,
    createdAt: l.createdAt,
    expiresAt: l.expiresAt,
    hasPhoto: Boolean(l.photo),
  };
}

export function publicListing(
  l: Listing & { seller?: (User & { spots?: PickupSpot[] }) | null },
) {
  return {
    ...listingSummary(l),
    description: l.description,
    seller: l.seller
      ? {
          id: l.seller.id,
          name: l.seller.name,
          score: l.seller.score,
          scoreCount: l.seller.scoreCount,
          spots: (l.seller.spots ?? []).map(publicSpot),
        }
      : null,
  };
}

export function publicMessage(m: Message) {
  return {
    id: m.id,
    senderId: m.senderId,
    body: m.body,
    readAt: m.readAt,
    createdAt: m.createdAt,
  };
}

export function publicDeal(d: Deal & { reviews?: Review[] }) {
  return {
    id: d.id,
    listingId: d.listingId,
    buyerId: d.buyerId,
    windowStart: d.windowStart,
    windowEnd: d.windowEnd,
    note: d.note,
    pickupLat: d.pickupLat,
    pickupLng: d.pickupLng,
    status: d.status,
    createdAt: d.createdAt,
    reviewed: (d.reviews ?? []).length > 0,
  };
}
