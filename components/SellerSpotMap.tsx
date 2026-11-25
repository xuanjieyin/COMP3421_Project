"use client";

import CampusMapView, { type MapMarker } from "@/components/CampusMapView";

export type Spot = { id: string; label: string; lat: number; lng: number };

type Props = {
  spots: Spot[];
  points?: { id: string; lat: number; lng: number; label: string }[];
  label: string;
  heightClassName?: string;
};

/**
 * Preview of where a deal can happen. Red pins are the seller's spots and blue
 * pins are meeting points buyers picked; the map itself is not clickable, since
 * only the offer form lets a buyer choose a point.
 */
export default function SellerSpotMap({ spots, points = [], label, heightClassName = "h-80" }: Props) {
  const markers: MapMarker[] = spots.map((spot, i) => ({
    id: spot.id,
    lat: spot.lat,
    lng: spot.lng,
    label: String(i + 1),
    active: true,
  }));

  for (const point of points) {
    markers.push({ ...point, variant: "chosen" });
  }

  return (
    <>
      <CampusMapView className="mt-3" heightClassName={heightClassName} markers={markers} label={label} />
      {spots.length > 0 && (
        <ol className="mt-2 flex flex-col gap-1 text-xs text-neutral-600">
          {spots.map((spot, index) => (
            <li key={spot.id} className="px-2 py-1">
              {index + 1}. {spot.label}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
