import { z } from "zod";
import { CATEGORIES, CONDITIONS, CAMPUS_DOMAIN, ZONES } from "@/lib/constants";

const polyuEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .refine(
    (email) => email.endsWith(CAMPUS_DOMAIN),
    `Use your PolyU address ending in ${CAMPUS_DOMAIN}.`,
  );

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(60),
  email: polyuEmail,
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Keep the password under 72 characters."),
});

export const loginSchema = z.object({
  email: polyuEmail,
  password: z.string().min(1, "Enter your password."),
});

export const listingSchema = z
  .object({
    title: z.string().trim().min(3, "Give the item a title.").max(120),
    description: z
      .string()
      .trim()
      .min(10, "Describe the item in a sentence or two.")
      .max(2000),
    price: z.coerce
      .number()
      .int("Use whole dollars.")
      .min(0, "Price cannot be negative.")
      .max(100_000, "That is beyond a student budget."),
    category: z.enum(CATEGORIES),
    condition: z.enum(CONDITIONS),
    zone: z.enum(ZONES),
    photoUrl: z
      .string()
      .trim()
      .url("Enter a valid image URL.")
      .max(500)
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .strict();

export const offerSchema = z
  .object({
    windowStart: z.coerce.date(),
    windowEnd: z.coerce.date(),
  })
  .refine((value) => value.windowEnd > value.windowStart, {
    message: "The pickup window must end after it starts.",
    path: ["windowEnd"],
  });

export const reviewSchema = z.object({
  dealId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().or(z.literal("").transform(() => undefined)),
});

export const reportSchema = z.object({
  listingId: z.string().min(1),
  reason: z.string().trim().min(10, "Explain what is wrong with the listing.").max(500),
});

export const searchSchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.enum(CATEGORIES).optional(),
  zone: z.enum(ZONES).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["newest", "price-asc", "price-desc"]).default("newest"),
});

export type SearchQuery = z.infer<typeof searchSchema>;
