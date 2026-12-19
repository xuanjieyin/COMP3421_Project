-- Both sides of a deal can rate each other once.
-- Drop the one-review-per-deal unique index; enforce one review per author per deal.

DROP INDEX "Review_dealId_key";

CREATE UNIQUE INDEX "Review_dealId_authorId_key" ON "Review"("dealId", "authorId");
