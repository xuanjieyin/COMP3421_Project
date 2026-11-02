export const CAMPUS_DOMAIN = "@connect.polyu.hk";

export const LISTING_LIFETIME_DAYS = 30;

export const CATEGORIES = [
  "Textbooks",
  "Electronics",
  "Furniture",
  "Clothing",
  "Other",
] as const;

export const CONDITIONS = ["New", "Like new", "Good", "Fair"] as const;

/** The six agreed meeting points on campus. */
export const ZONES = [
  "Core A Podium",
  "Block Z Piazza",
  "Paula Library Entrance",
  "Student Halls Reception",
  "Core P Canteen",
  "Sports Ground Gate",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Condition = (typeof CONDITIONS)[number];
export type Zone = (typeof ZONES)[number];
