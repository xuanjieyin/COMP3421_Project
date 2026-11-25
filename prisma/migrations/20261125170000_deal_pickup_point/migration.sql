-- Buyers pick their own meeting point on the map; the seller's spots are only
-- suggestions, so the chosen coordinates live on the deal itself.

-- AlterTable
ALTER TABLE "Deal" ADD COLUMN "pickupLat" DOUBLE PRECISION,
ADD COLUMN "pickupLng" DOUBLE PRECISION;