-- Pickup spots move from the listing to the seller: every listing a seller
-- owns is handed over at one of the spots saved on their profile.

-- CreateTable
CREATE TABLE "PickupSpot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PickupSpot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PickupSpot_userId_idx" ON "PickupSpot"("userId");

-- AddForeignKey
ALTER TABLE "PickupSpot" ADD CONSTRAINT "PickupSpot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Carry the old per-listing pins over to the seller that owned the listing.
INSERT INTO "PickupSpot" ("id", "userId", "label", "lat", "lng")
SELECT DISTINCT ON ("sellerId", "lat", "lng")
    concat('legacy_', md5(concat("sellerId", "lat", "lng"))),
    "sellerId",
    COALESCE("placeLabel", 'Campus'),
    "lat",
    "lng"
FROM "Listing"
WHERE "lat" IS NOT NULL AND "lng" IS NOT NULL;

-- AlterTable. Dropping "zone" also drops the old (status, category, zone) index,
-- so it is recreated below without the column.
ALTER TABLE "Listing" DROP COLUMN "zone",
DROP COLUMN "lat",
DROP COLUMN "lng",
DROP COLUMN "placeLabel";

-- CreateIndex
CREATE INDEX "Listing_status_category_idx" ON "Listing"("status", "category");
