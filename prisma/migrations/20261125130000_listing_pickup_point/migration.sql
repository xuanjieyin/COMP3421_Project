-- The meeting point a seller picked on the map. `zone` stays, so the existing
-- zone filter keeps working; these columns add the exact spot inside that zone.
ALTER TABLE "Listing"
  ADD COLUMN "lat" DOUBLE PRECISION,
  ADD COLUMN "lng" DOUBLE PRECISION,
  ADD COLUMN "placeLabel" TEXT;
