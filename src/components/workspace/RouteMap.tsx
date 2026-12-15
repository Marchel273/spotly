'use client';

import React, { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Clock, LocateFixed, Navigation, Route } from 'lucide-react';
import { estimateRouteMetrics } from '@/lib/geo';
import { formatRupiah } from '@/lib/format';
import type { ItineraryItem } from '@/types/tripwe';

interface RouteMapProps {
  items: ItineraryItem[];
  dayLabel: string;
  fallbackCenter: { lat: number; lng: number };
}

function formatDurationLabel(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} mnt`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} jam ${mins} mnt` : `${hours} jam`;
}

function createNumberedMarker(number: number) {
  return L.divIcon({
    className: 'tripwe-numbered-marker',
    html: `<div style="
      width: 30px;
      height: 30px;
      border-radius: 9999px;
      background: #4F46E5;
      color: #FFFFFF;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 12px rgba(79,70,229,0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 12px;
      font-family: var(--font-poppins), sans-serif;
    ">${number}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

function FitBoundsHelper({
  points,
  fallbackCenter,
  recenterSignal,
}: {
  points: Array<[number, number]>;
  fallbackCenter: { lat: number; lng: number };
  recenterSignal: number;
}) {
  const map = useMap();

  useEffect(() => {
    const syncMapView = () => {
      map.invalidateSize({ animate: false });
      if (points.length === 0) {
        map.setView([fallbackCenter.lat, fallbackCenter.lng], 12);
        return;
      }
      if (points.length === 1) {
        map.setView(points[0], 13);
        return;
      }
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [38, 38], maxZoom: 14 });
    };

    syncMapView();
    const timer = window.setTimeout(syncMapView, 180);

    const container = map.getContainer();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && container) {
      ro = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      ro.observe(container);
    }

    return () => {
      window.clearTimeout(timer);
      ro?.disconnect();
    };
  }, [map, points, fallbackCenter.lat, fallbackCenter.lng, recenterSignal]);

  return null;
}

export default function RouteMap({ items, dayLabel, fallbackCenter }: RouteMapProps) {
  const [recenterSignal, setRecenterSignal] = React.useState(0);

  const coordinates = useMemo<[number, number][]>(
    () => items.map((item) => [item.place_snapshot.lat, item.place_snapshot.lng]),
    [items]
  );

  const metrics = useMemo(
    () =>
      estimateRouteMetrics(
        items.map((item) => ({
          lat: item.place_snapshot.lat,
          lng: item.place_snapshot.lng,
        }))
      ),
    [items]
  );

  const initialCenter: [number, number] =
    coordinates[0] ?? [fallbackCenter.lat, fallbackCenter.lng];

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs lg:h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Route className="h-4 w-4 shrink-0 text-[#4F46E5]" />
            <h2 className="truncate font-display text-sm font-bold text-[#0F172A]">
              Peta Rute Interaktif
            </h2>
          </div>
          <p className="truncate text-[11px] text-slate-500">{dayLabel}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="tabular-nums inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#4F46E5]">
            <Navigation className="h-3 w-3 shrink-0" />
            {metrics.totalDistanceKm} km
          </span>
          <span className="tabular-nums inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
            <Clock className="h-3 w-3 shrink-0 text-[#4F46E5]" />
            ± {formatDurationLabel(metrics.estimatedMinutes)}
          </span>
        </div>
      </div>

      {/* Explicit non-collapsible height container on mobile so flex-col never collapses map to 0px */}
      <div
        className="relative h-[320px] min-h-[320px] w-full flex-none overflow-hidden bg-slate-100 sm:h-[360px] lg:min-h-[420px] lg:flex-1"
      >
        <MapContainer
          center={initialCenter}
          zoom={12}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%', minHeight: '320px' }}
          className="z-0 h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBoundsHelper
            points={coordinates}
            fallbackCenter={fallbackCenter}
            recenterSignal={recenterSignal}
          />

          {coordinates.length > 1 && (
            <Polyline
              positions={coordinates}
              pathOptions={{
                color: '#4F46E5',
                weight: 3.5,
                opacity: 0.85,
                dashArray: '8, 8',
              }}
            />
          )}

          {items.map((item, idx) => (
            <Marker
              key={item.id}
              position={[item.place_snapshot.lat, item.place_snapshot.lng]}
              icon={createNumberedMarker(idx + 1)}
            >
              <Popup>
                <div className="min-w-[180px] font-sans">
                  <span className="inline-block rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-bold text-[#4F46E5]">
                    Stop #{idx + 1} • {item.time_slot}
                  </span>
                  <p className="mt-1 text-xs font-bold text-[#0F172A]">
                    {item.place_snapshot.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.place_snapshot.city} • {formatRupiah(item.estimated_cost)}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Quick Recenter Map Pill */}
        <button
          type="button"
          onClick={() => setRecenterSignal((s) => s + 1)}
          aria-label="Pusatkan ulang peta rute"
          title="Pusatkan ulang semua titik rute"
          className="absolute right-2.5 top-2.5 z-[400] inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] shadow-md backdrop-blur-sm transition hover:border-[#4F46E5] hover:text-[#4F46E5]"
        >
          <LocateFixed className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>Pusatkan</span>
        </button>
      </div>

      {/* Numbered Route Sequence Legend */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        {items.length === 0 ? (
          <p className="text-center text-xs text-slate-500">
            Seret tempat dari kolom Wishlist ke hari ini untuk melihat rute otomatis di peta.
          </p>
        ) : (
          <div className="tripwe-scroll max-h-[155px] space-y-1.5 overflow-y-auto">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="truncate font-semibold text-[#0F172A]">
                    {item.place_snapshot.name}
                  </span>
                </div>
                <span className="tabular-nums shrink-0 text-[11px] font-medium text-slate-500">
                  {item.time_slot}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
