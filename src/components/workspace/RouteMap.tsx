'use client';

import React, { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Clock, Navigation, Route } from 'lucide-react';
import { estimateRouteMetrics } from '@/lib/geo';
import { formatRupiah } from '@/lib/format';
import type { ItineraryItem } from '@/types/tripwe';

interface RouteMapProps {
  items: ItineraryItem[];
  dayLabel: string;
  fallbackCenter: { lat: number; lng: number };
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
}: {
  points: Array<[number, number]>;
  fallbackCenter: { lat: number; lng: number };
}) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) {
      map.setView([fallbackCenter.lat, fallbackCenter.lng], 12);
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [42, 42], maxZoom: 14 });
  }, [map, points, fallbackCenter.lat, fallbackCenter.lng]);

  return null;
}

export default function RouteMap({ items, dayLabel, fallbackCenter }: RouteMapProps) {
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
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3.5">
        <div>
          <div className="flex items-center gap-1.5">
            <Route className="h-4 w-4 text-[#4F46E5]" />
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              Peta Rute Interaktif
            </h2>
          </div>
          <p className="text-[11px] text-slate-500">{dayLabel}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#4F46E5]">
            <Navigation className="h-3 w-3" />
            {metrics.totalDistanceKm} km
          </span>
          <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
            <Clock className="h-3 w-3 text-[#4F46E5]" />
            ± {metrics.estimatedMinutes} mnt
          </span>
        </div>
      </div>

      {/* Leaflet Map */}
      <div className="relative h-[340px] w-full flex-1 bg-slate-100 lg:min-h-[420px]">
        <MapContainer
          center={initialCenter}
          zoom={12}
          scrollWheelZoom={true}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBoundsHelper points={coordinates} fallbackCenter={fallbackCenter} />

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
                  <p className="mt-1 font-bold text-xs text-[#0F172A]">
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
      </div>

      {/* Numbered Route Sequence Legend */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        {items.length === 0 ? (
          <p className="text-center text-xs text-slate-500">
            Seret tempat dari kolom Wishlist ke hari ini untuk melihat rute otomatis di peta.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-[150px] overflow-y-auto tripwe-scroll">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 text-xs border border-[#E2E8F0]"
              >
                <div className="flex items-center gap-2 min-w-0">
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
