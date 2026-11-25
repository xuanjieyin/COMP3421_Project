"use client";

import { useEffect, useRef, useState } from "react";
import { CAMPUS_VIEW, campusPlaces, type CampusPlace } from "@/lib/campus/place";

export type Picked = {
  lat: number;
  lng: number;
  node: CampusPlace | null;
  label?: string;
};

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  href?: string;
  active?: boolean;
  /** "chosen" marks a point picked by a user, drawn in blue with its label. */
  variant?: "chosen";
};

type Props = {
  markers?: MapMarker[];
  pick?: { lat: number; lng: number; label?: string } | null;
  onPick?: (point: Picked) => void;
  focusPick?: boolean;
  className?: string;
  heightClassName?: string;
  label?: string;
  hint?: string;
};

type View = { lat: number; lng: number; zoom: number };

const TILE = 256;
const MIN_ZOOM = 15;
const MAX_ZOOM = 19;
const MAX_TILES = 60;
const BUTTON =
  "grid h-7 w-7 place-items-center rounded-md border border-neutral-300 bg-white/95 text-sm text-neutral-700 shadow-sm hover:border-neutral-500";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function project(lat: number, lng: number, zoom: number) {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

function unproject(x: number, y: number, zoom: number) {
  const size = TILE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return {
    lat: (180 / Math.PI) * Math.atan(Math.sinh(n)),
    lng: (x / size) * 360 - 180,
  };
}

export default function CampusMapView({
  markers,
  pick,
  onPick,
  focusPick = false,
  className = "",
  heightClassName = "h-64",
  label = "Map of the PolyU campus",
  hint,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; lat: number; lng: number; moved: boolean } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>(() =>
    focusPick && pick ? { lat: pick.lat, lng: pick.lng, zoom: 18 } : CAMPUS_VIEW,
  );
  const viewRef = useRef(view);
  const onPickRef = useRef(onPick);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ w: element.clientWidth, h: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function zoomBy(screenX: number, screenY: number, step: number) {
    const element = host.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    setView((previous) => {
      const zoom = clamp(previous.zoom + step, MIN_ZOOM, MAX_ZOOM);
      if (zoom === previous.zoom) return previous;
      const center = project(previous.lat, previous.lng, previous.zoom);
      const anchor = unproject(
        center.x - rect.width / 2 + screenX,
        center.y - rect.height / 2 + screenY,
        previous.zoom,
      );
      const moved = project(anchor.lat, anchor.lng, zoom);
      const next = unproject(moved.x + rect.width / 2 - screenX, moved.y + rect.height / 2 - screenY, zoom);
      return { lat: next.lat, lng: next.lng, zoom };
    });
  }

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      zoomBy(event.clientX - rect.left, event.clientY - rect.top, event.deltaY > 0 ? -1 : 1);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    const finish = (event: PointerEvent) => {
      const current = drag.current;
      drag.current = null;
      if (!current || current.moved) return;

      const target = document.elementFromPoint(event.clientX, event.clientY);
      if (target?.closest("a")) return;
      const placeElement = target?.closest("[data-place-id]");
      const place = placeElement ? campusPlaces.find((item) => item.id === placeElement.getAttribute("data-place-id")) : null;
      if (place) {
        onPickRef.current?.({ lat: place.lat, lng: place.lng, node: place });
        return;
      }
      if (!onPickRef.current) return;

      const element = host.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const current2 = viewRef.current;
      const center = project(current2.lat, current2.lng, current2.zoom);
      const latlng = unproject(
        center.x - rect.width / 2 + (event.clientX - rect.left),
        center.y - rect.height / 2 + (event.clientY - rect.top),
        current2.zoom,
      );
      onPickRef.current({ lat: latlng.lat, lng: latlng.lng, node: null });
    };

    const move = (event: PointerEvent) => {
      const current = drag.current;
      if (!current) return;
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      if (!current.moved && Math.hypot(dx, dy) > 3) current.moved = true;
      if (!current.moved) return;
      const { zoom } = viewRef.current;
      const center = project(current.lat, current.lng, zoom);
      const next = unproject(center.x - dx, center.y - dy, zoom);
      setView((previous) => ({ ...previous, lat: next.lat, lng: next.lng }));
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, []);

  const pickLat = pick?.lat ?? null;
  const pickLng = pick?.lng ?? null;

  const center = project(view.lat, view.lng, view.zoom);
  const origin = { x: center.x - size.w / 2, y: center.y - size.h / 2 };
  const tileZoom = clamp(Math.floor(view.zoom), MIN_ZOOM, MAX_ZOOM);
  const tileSize = TILE * 2 ** (view.zoom - tileZoom);

  const tiles: { key: string; src: string; x: number; y: number }[] = [];
  if (size.w > 0 && size.h > 0) {
    const last = 2 ** tileZoom;
    for (let x = Math.floor(origin.x / tileSize); x <= Math.floor((origin.x + size.w) / tileSize); x += 1) {
      for (let y = Math.floor(origin.y / tileSize); y <= Math.floor((origin.y + size.h) / tileSize); y += 1) {
        if (x < 0 || y < 0 || x >= last || y >= last) continue;
        tiles.push({
          key: `${tileZoom}/${x}/${y}`,
          src: `https://tile.openstreetmap.org/${tileZoom}/${x}/${y}.png`,
          x: x * tileSize - origin.x,
          y: y * tileSize - origin.y,
        });
      }
    }
  }

  const toScreen = (lat: number, lng: number) => {
    const point = project(lat, lng, view.zoom);
    return { x: point.x - origin.x, y: point.y - origin.y };
  };

  const visiblePlaces =
    size.w > 0
      ? campusPlaces
          .map((place) => ({ place, point: toScreen(place.lat, place.lng) }))
          .filter(({ point }) => point.x > -12 && point.y > -12 && point.x < size.w + 12 && point.y < size.h + 12)
      : [];

  const pickPoint = pickLat !== null && pickLng !== null && size.w > 0 ? toScreen(pickLat, pickLng) : null;
  const hintText = hint ?? (onPick ? "Click a pin or anywhere on the map" : "Drag to pan · Ctrl + scroll to zoom");

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-neutral-200 bg-neutral-200 ${heightClassName} ${className}`}
    >
      <div
        ref={host}
        role="region"
        aria-label={label}
        className="h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          drag.current = { x: event.clientX, y: event.clientY, lat: view.lat, lng: view.lng, moved: false };
        }}
      >
        <svg width={size.w || 1} height={size.h || 1} className="block">
          {size.w > 0 && size.h > 0 && (
            <>
              {tiles.length <= MAX_TILES &&
            tiles.map((tile) => (
              <image
                key={tile.key}
                href={tile.src}
                x={tile.x}
                y={tile.y}
                width={tileSize}
                height={tileSize}
                preserveAspectRatio="none"
                className="pointer-events-none"
              />
            ))}

          {visiblePlaces.map(({ place, point }) => (
            <g key={place.id} data-place-id={place.id} className={onPick ? "cursor-pointer" : undefined}>
              <title>{place.name}</title>
              <circle cx={point.x} cy={point.y} r={10} fill="transparent" />
              <circle cx={point.x} cy={point.y} r={4} fill="#9ca3af" stroke="#4b5563" strokeWidth={1.2} />
            </g>
          ))}

          {(markers ?? []).map((marker) => {
            const point = toScreen(marker.lat, marker.lng);
            const chosen = marker.variant === "chosen";
            const labelled = marker.active || chosen;
            const shape = (
              <g>
                <title>{marker.label}</title>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={labelled ? 8 : 6}
                  fill={chosen ? "#1d4ed8" : marker.active ? "#dc2626" : "#262626"}
                  stroke="#fff"
                  strokeWidth={2}
                />
                {labelled && (
                  <text
                    x={point.x}
                    y={point.y - 13}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill={chosen ? "#1e3a8a" : "#7f1d1d"}
                    stroke="#fff"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {marker.label}
                  </text>
                )}
              </g>
            );
            return marker.href ? (
              <a key={marker.id} href={marker.href}>
                {shape}
              </a>
            ) : (
              <g key={marker.id}>{shape}</g>
            );
          })}

          {pickPoint && (
            <g className="pointer-events-none">
              <circle cx={pickPoint.x} cy={pickPoint.y} r={16} fill="#1d4ed8" opacity={0.15} />
              <circle cx={pickPoint.x} cy={pickPoint.y} r={7} fill="#1d4ed8" stroke="#fff" strokeWidth={2} />
              <text
                x={pickPoint.x}
                y={pickPoint.y - 14}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fill="#1e3a8a"
                stroke="#fff"
                strokeWidth={3}
                paintOrder="stroke"
              >
                {pick?.label ?? "Your meeting point"}
              </text>
            </g>
          )}
            </>
          )}
        </svg>
      </div>

      <div className="pointer-events-none absolute right-2 top-2 max-w-[60%] truncate rounded bg-white/85 px-2 py-1 text-[11px] text-neutral-600">
        {hintText}
      </div>

      <div className="absolute right-2 top-11 flex flex-col gap-1">
        <button type="button" aria-label="Zoom in" className={BUTTON} onClick={() => zoomBy(size.w / 2, size.h / 2, 1)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" className={BUTTON} onClick={() => zoomBy(size.w / 2, size.h / 2, -1)}>
          −
        </button>
        <button type="button" aria-label="Reset the map" className={BUTTON} onClick={() => setView(CAMPUS_VIEW)}>
          ⤢
        </button>
      </div>

      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-1 right-2 text-[10px] text-neutral-600 hover:underline"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
