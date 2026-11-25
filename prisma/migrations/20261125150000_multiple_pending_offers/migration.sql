-- A listing can receive several pending offers at once (like a Carousell
-- offer list). Postgres still guarantees that at most one of them is accepted,
-- and that a buyer keeps at most one open offer per listing.
DROP INDEX "deal_one_live_per_listing";

CREATE UNIQUE INDEX "deal_one_accepted_per_listing"
  ON "Deal"("listingId")
  WHERE status = 'ACCEPTED';

CREATE UNIQUE INDEX "deal_one_pending_per_buyer"
  ON "Deal"("listingId", "buyerId")
  WHERE status = 'PENDING';
