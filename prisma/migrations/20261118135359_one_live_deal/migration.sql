-- "One listing has at most one live deal" — the rule drawn in the outline cannot
-- be expressed in schema.prisma, so it is enforced by Postgres itself.
CREATE UNIQUE INDEX "deal_one_live_per_listing"
  ON "Deal"("listingId")
  WHERE status IN ('PENDING', 'ACCEPTED');
