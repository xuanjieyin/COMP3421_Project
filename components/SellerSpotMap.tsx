"use client";

import { useState } from "react";
import CampusMapView, { type MapMarker, type Picked } from "@/components/CampusMapView";
import { distanceMetres, nearestPlace } from "@/lib/campus/place";

export type Spot = { id: string; label: string; lat: number; lng: number };

type Inspected = {
  lat: number;
  lng: number;
  index: number;
  metres: number;
  place: string | null;
};

type Props = {
  spots: Spot[];
  label: string;
  heightClassName?: string;
};

/** Read-only map of a seller's spots: a click says which spot is closest. */
export default function SellerSpotMap({ spots, label, heightClassName = "h-80" }: Props) {
  const [inspected, setInspected] = useState<Inspected | null>(null);

  function choosePoint(picked: Picked) {
    let index = 0;
    let metres = Number.POSITIVE_INFINITY;
    spots.forEach((spot, i) => {
      const distance = distanceMetres(picked.lat, picked.lng, spot.lat, spot.lng);
      if (distance < metres) {
        metres = distance;
        index = i;
      }
    });
    setInspected({
      lat: picked.lat,
      lng: picked.lng,
      index,
      metres: Math.round(metres),
      place: picked.node?.name ?? nearestPlace(picked.lat, picked.lng)?.place.name ?? null,
    });
  }

  const markers: MapMarker[] = spots.map((spot, i) => ({
    id: spot.id,
    lat: spot.lat,
    lng: spot.lng,
    label: String(i + 1),
    active: true,
  }));

  if (inspected && inspected.metres > 15) {
    markers.push({ id: "inspected", lat: inspected.lat, lng: inspected.lng, label: "Here" });
  }

  const selected = inspected ? spots[inspected.index] : null;

  return (
    <>
      <CampusMapView
        className="mt-3"
        heightClassName={heightClassName}
        markers={markers}
        onPick={choosePoint}
        label={label}
        hint="Click a pin or anywhere on the map to find the closest pickup spot"
      />
      {selected && inspected ? (
        <p className="mt-2 text-xs text-neutral-600" aria-live="polite">
          {inspected.place ? `${inspected.place} — ` : ""}
          {inspected.metres} m from spot {inspected.index + 1} ({selected.label})
        </p>
      ) : (
        <p className="mt-2 text-xs text-neutral-500">Click the map to see which pickup spot is closest.</p>
      )}
      <ol className="mt-2 flex flex-col gap-1 text-xs text-neutral-600">
        {spots.map((spot, index) => {
          const active = inspected?.index === index;
          return (
            <li
              key={spot.id}
              className={active ? "rounded bg-neutral-100 px-2 py-1 font-medium text-neutral-900" : "px-2 py-1"}
            >
              {index + 1}. {spot.label}
            </li>
          );
        })}
      </ol>
    </>
  );
}
