// Fixed lists. These are not user data, so they live in code and not in a table.
// Sellers save their own pickup spots on the map; these are the suggested ones.
export const ZONES = [
  { id: "library-p", name: "Library P/F", lat: 22.30528, lng: 114.17905, hint: "P/F lobby of the Pao Yue-kong Library." },
  { id: "core-a", name: "Core A podium", lat: 22.30422, lng: 114.17861, hint: "Podium level of Core A, by the escalators." },
  { id: "core-z", name: "Core Z podium", lat: 22.30565, lng: 114.17958, hint: "Podium level of Core Z, near the lifts." },
  { id: "va-canteen", name: "VA Canteen", lat: 22.30344, lng: 114.17805, hint: "Outside the VA canteen seating area." },
  { id: "hall-hmt", name: "Homantin Halls", lat: 22.3117, lng: 114.1823, hint: "Reception of the Homantin student halls." },
  { id: "hall-hh", name: "Hung Hom Halls", lat: 22.30485, lng: 114.18296, hint: "Reception of the Hung Hom student halls." },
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

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id as string);
export const CONDITION_IDS = CONDITIONS.map((c) => c.id as string);

export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;
export const conditionName = (id: string) => CONDITIONS.find((c) => c.id === id)?.name ?? id;

// A listing stays up for 30 days.
export const LISTING_TTL_DAYS = 30;
// Photos are stored in the database, so they are capped at 2 MB.
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
// Sign-up is limited to PolyU addresses.
export const CAMPUS_DOMAIN = "@connect.polyu.hk";
