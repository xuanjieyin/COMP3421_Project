import type { Deal, DealStatus, User } from "@prisma/client";
import { HttpError } from "./http";

export type DealAction = "accept" | "decline" | "complete" | "cancel";

/**
 * Deal state machine.
 *
 *   PENDING --accept--> ACCEPTED --complete--> COMPLETED
 *      |                    |
 *      +--decline--> DECLINED
 *                           +--cancel--> CANCELLED
 */
const TRANSITIONS: Record<DealAction, { from: DealStatus; to: DealStatus }> = {
  accept: { from: "PENDING", to: "ACCEPTED" },
  decline: { from: "PENDING", to: "DECLINED" },
  complete: { from: "ACCEPTED", to: "COMPLETED" },
  cancel: { from: "ACCEPTED", to: "CANCELLED" },
};

/** Who is allowed to press which button. */
const ACTOR_RULES: Record<DealAction, (actorId: string, sellerId: string, buyerId: string) => boolean> = {
  accept: (actorId, sellerId) => actorId === sellerId,
  decline: (actorId, sellerId) => actorId === sellerId,
  complete: (actorId, sellerId) => actorId === sellerId,
  cancel: (actorId, sellerId, buyerId) => actorId === sellerId || actorId === buyerId,
};

export function nextStatus(action: DealAction, current: DealStatus): DealStatus {
  const rule = TRANSITIONS[action];
  if (!rule) throw new HttpError(400, "BAD_ACTION", "Unknown action.");
  if (current !== rule.from) {
    throw new HttpError(
      409,
      "BAD_STATE",
      `Cannot ${action} a deal that is ${current.toLowerCase()}.`,
    );
  }
  return rule.to;
}

export function listingStatusFor(action: DealAction): "RESERVED" | "SOLD" | "AVAILABLE" {
  if (action === "accept") return "RESERVED";
  if (action === "complete") return "SOLD";
  return "AVAILABLE";
}

export function assertCanAct(
  deal: Pick<Deal, "buyerId" | "status">,
  action: DealAction,
  actor: Pick<User, "id">,
  sellerId: string,
) {
  if (!ACTOR_RULES[action](actor.id, sellerId, deal.buyerId)) {
    throw new HttpError(403, "FORBIDDEN", "You cannot do that on this deal.");
  }
}
