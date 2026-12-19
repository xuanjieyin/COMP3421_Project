import type { ListingStatus, Prisma } from "@prisma/client";

export type LockedListing = {
  id: string;
  sellerId: string;
  title: string;
  status: ListingStatus;
  expiresAt: Date;
};

export async function lockListingForUpdate(tx: Prisma.TransactionClient, id: string) {
  const rows = await tx.$queryRaw<LockedListing[]>`
    SELECT id, "sellerId", title, status, "expiresAt"
    FROM "Listing"
    WHERE id = ${id}
    FOR UPDATE`;
  return rows[0] ?? null;
}

export async function lockListingForShare(tx: Prisma.TransactionClient, id: string) {
  const rows = await tx.$queryRaw<LockedListing[]>`
    SELECT id, "sellerId", title, status, "expiresAt"
    FROM "Listing"
    WHERE id = ${id}
    FOR SHARE`;
  return rows[0] ?? null;
}

export async function lockUserForUpdate(tx: Prisma.TransactionClient, id: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
  return rows[0] ?? null;
}
