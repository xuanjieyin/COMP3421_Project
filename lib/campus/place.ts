import raw from "./map-data.json";

export type CampusPlace = { id: string; name: string; lat: number; lng: number };

export const campusPlaces = raw.places as CampusPlace[];

export const CAMPUS_BOUNDS = {
  minLat: 22.296,
  maxLat: 22.318,
  minLng: 114.166,
  maxLng: 114.196,
};

export const CAMPUS_VIEW = { lat: 22.30495, lng: 114.17945, zoom: 17 };

export function distanceMetres(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const midLat = ((lat1 + lat2) / 2) * (Math.PI / 180);
  const dy = (lat2 - lat1) * 111320;
  const dx = (lng2 - lng1) * 111320 * Math.cos(midLat);
  return Math.hypot(dx, dy);
}

export function nearestPlace(lat: number, lng: number, maxMetres = 120) {
  let best: { place: CampusPlace; metres: number } | null = null;
  for (const place of campusPlaces) {
    const metres = distanceMetres(lat, lng, place.lat, place.lng);
    if (!best || metres < best.metres) best = { place, metres };
  }
  return best && best.metres <= maxMetres ? best : null;
}

/** Short human label for a meeting point a buyer picked on the map. */
export function describePickup(lat: number, lng: number): string {
  const near = nearestPlace(lat, lng, 250);
  if (near) return `near ${near.place.name}`;
  return `at ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
