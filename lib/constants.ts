// Fixed lists. These are not user data, so they live in code and not in a table.
export const ZONES = [
  { id: "library-p", name: "Library P/F" },
  { id: "core-a", name: "Core A podium" },
  { id: "core-z", name: "Core Z podium" },
  { id: "va-canteen", name: "VA Canteen" },
  { id: "hall-hmt", name: "Homantin Halls" },
  { id: "hall-hh", name: "Hung Hom Halls" },
] as const;

export const CATEGORIES = [
  { id: "textbook", name: "Textbook" },
  { id: "electronics", name: "Electronics" },
  { id: "furniture", name: "Furniture" },
  { id: "clothes", name: "Clothes" },
  { id: "other", name: "Other" },
] as const;

export const CONDITIONS = [
  { id: "new", name: "New" },
  { id: "like-new", name: "Like new" },
  { id: "good", name: "Good" },
  { id: "fair", name: "Fair" },
] as const;

export const ZONE_IDS = ZONES.map((z) => z.id as string);
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id as string);
export const CONDITION_IDS = CONDITIONS.map((c) => c.id as string);

export const zoneName = (id: string) => ZONES.find((z) => z.id === id)?.name ?? id;
export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;
export const conditionName = (id: string) => CONDITIONS.find((c) => c.id === id)?.name ?? id;

// A listing stays up for 30 days.
export const LISTING_TTL_DAYS = 30;
// Photos are stored in the database, so they are capped at 2 MB.
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
// Sign-up is limited to PolyU addresses.
export const CAMPUS_DOMAIN = "@connect.polyu.hk";
