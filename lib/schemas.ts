import { z } from "zod";
import { CAMPUS_BOUNDS } from "./campus/place";
import {
  CAMPUS_DOMAIN,
  CATEGORY_IDS,
  CONDITION_IDS,
  MAX_PHOTO_BYTES,
} from "./constants";
import { HttpError } from "./http";

const emailString = z
  .string()
  .trim()
  .refine((v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter a valid email.");

// Registration is limited to PolyU email addresses.
export const registerSchema = z.object({
  email: emailString.refine(
    (v) => v.toLowerCase().endsWith(CAMPUS_DOMAIN),
    `Use your PolyU address (${CAMPUS_DOMAIN}).`,
  ),
  name: z.string().trim().min(2, "At least 2 characters.").max(40),
  password: z.string().min(8, "At least 8 characters.").max(72),
});

export const loginSchema = z.object({
  email: emailString,
  password: z.string().min(1, "Password is required."),
});

export const listingInput = z.object({
  title: z.string().trim().min(3, "At least 3 characters.").max(80),
  description: z.string().trim().min(10, "Say a bit more.").max(2000),
  price: z.number().int().min(0).max(200_000),
  category: z.string().refine((v) => CATEGORY_IDS.includes(v), "Unknown category."),
  condition: z.string().refine((v) => CONDITION_IDS.includes(v), "Unknown condition."),
  // A listing must show the item, so the photo cannot be skipped when posting.
  photo: z
    .string({ error: "Add a photo of the item." })
    .regex(/^data:image\/(png|jpeg|webp);base64,/, "Photo must be a PNG, JPEG or WebP."),
});

export const listingPatch = listingInput.partial();

// A pickup spot sits inside the campus bounds so the map stays useful.
export const spotInput = z.object({
  label: z.string().trim().min(2, "Give the spot a name.").max(60),
  lat: z.number().min(CAMPUS_BOUNDS.minLat).max(CAMPUS_BOUNDS.maxLat),
  lng: z.number().min(CAMPUS_BOUNDS.minLng).max(CAMPUS_BOUNDS.maxLng),
});

export const spotPatch = spotInput.pick({ label: true });

export const dealInput = z.object({
  windowStart: z.string().min(1, "Pick a start time."),
  windowEnd: z.string().min(1, "Pick an end time."),
  note: z.string().trim().max(200).optional(),
  // Buyers choose their own meeting point; seller spots are only suggestions.
  pickupLat: z.number().min(CAMPUS_BOUNDS.minLat).max(CAMPUS_BOUNDS.maxLat),
  pickupLng: z.number().min(CAMPUS_BOUNDS.minLng).max(CAMPUS_BOUNDS.maxLng),
});

export const dealAction = z.object({
  action: z.enum(["accept", "decline", "complete", "cancel"]),
});

export const conversationInput = z.object({
  listingId: z.string().min(1),
});

export const messageInput = z.object({
  body: z.string().trim().min(1, "Write a message.").max(1000),
});

export const reviewInput = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

export const reportInput = z
  .object({
    listingId: z.string().min(1).optional(),
    targetUserId: z.string().min(1).optional(),
    messageId: z.string().min(1).optional(),
    reason: z.string().trim().min(5, "Tell us what is wrong.").max(300),
  })
  .refine(
    (v) => [v.listingId, v.targetUserId, v.messageId].filter(Boolean).length === 1,
    { message: "Report exactly one listing, user or message." },
  );

export const modActionInput = z.object({
  action: z.enum(["remove", "dismiss"]),
  reason: z.string().trim().max(300).optional(),
});

export const modListingInput = z.object({
  reason: z.string().trim().min(3, "Give a reason.").max(300),
});

export const userActionInput = z.object({
  action: z.enum(["suspend", "restore"]),
  reason: z.string().trim().max(300).optional(),
});

// Turn a data URL into bytes and reject anything over 2 MB.
export function decodePhoto(dataUrl: string): { bytes: Buffer; type: string } {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s.exec(dataUrl);
  if (!match) throw new HttpError(400, "BAD_PHOTO", "Photo must be PNG, JPEG or WebP.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength > MAX_PHOTO_BYTES) {
    throw new HttpError(400, "PHOTO_TOO_LARGE", "Photos must be 2 MB or smaller.");
  }
  return { bytes, type: match[1] };
}

export function photoToDataUrl(photo: Uint8Array | null, type: string | null) {
  if (!photo) return null;
  return `data:${type ?? "image/jpeg"};base64,${Buffer.from(photo).toString("base64")}`;
}
