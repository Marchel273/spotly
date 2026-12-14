'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  Heart,
  MapPin,
  Star,
  Plus,
  Vote,
  Wifi,
  PlugZap,
  Trees,
  Clock,
  Sparkles,
  Eye,
  Images,
  UtensilsCrossed,
} from 'lucide-react';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';
import { formatDistance, formatRupiah } from '@/lib/format';
import type { DashboardTab, Place } from '@/types/tripwe';

interface PlaceCardProps {
  place: Place;
  index?: number;
  activeTab: DashboardTab;
  isSaved: boolean;
  onToggleSave: (placeId: string) => void;
  onViewDetail: (place: Place) => void;
  onAddToItinerary: (place: Place) => void;
  onThrowToVoting?: (place: Place) => void;
  isAddedToTrip?: boolean;
}

export default function PlaceCard({
  place,
  index = 0,
  activeTab,
  isSaved,
  onToggleSave,
  onViewDetail,
  onAddToItinerary,
  onThrowToVoting,
  isAddedToTrip,
}: PlaceCardProps) {
  const showDistance = activeTab === 'cafe' || place.distance_meters !== undefined;

  const badgeLabel =
    activeTab === 'cafe' && place.distance_meters !== undefined
      ? place.is_newly_opened
        ? `${formatDistance(place.distance_meters)} • Baru Buka`
        : `${formatDistance(place.distance_meters)} • ${place.status_badge || 'WFC Ready'}`
      : place.mood_match_percentage
        ? `${place.mood_match_percentage}% Mood`
        : place.status_badge || (place.is_newly_opened ? 'Baru Buka' : 'Terpopuler');

  const badgeStyle =
    badgeLabel.includes('Baru Buka')
      ? 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
      : badgeLabel.includes('Mood')
        ? 'bg-[#EEF2FF]/95 text-[#4F46E5] border-indigo-200'
        : 'bg-white/95 text-[#0F172A] border-[#E2E8F0]';

  const facilityChips: Array<{ label: string; icon: React.ComponentType<{ className?: string }> }> = [];
  if (place.facilities.wifi) {
    facilityChips.push({
      label: place.facilities.wifi_mbps ? `Wi-Fi ${place.facilities.wifi_mbps} Mbps` : 'Wi-Fi Cepat',
      icon: Wifi,
    });
  }
  if (place.facilities.power_outlets) {
    facilityChips.push({ label: 'Banyak Colokan', icon: PlugZap });
  }
  if (place.facilities.outdoor) {
    facilityChips.push({ label: 'Area Outdoor', icon: Trees });
  }
  if (place.facilities.open_24h) {
    facilityChips.push({ label: 'Buka 24 Jam', icon: Clock });
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay: Math.min(index % 3, 2) * 0.08, ease: TRIPWE_EASE }}
      whileHover={{ y: -5 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-shadow duration-200 hover:border-[#4F46E5]/30 hover:shadow-xl"
    >
      {/* Cover Image */}
      <div
        onClick={() => onViewDetail(place)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onViewDetail(place);
          }
        }}
        className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-100"
      >
        <Image
          src={place.image_url}
          alt={place.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-slate-900/10" />

        {/* Top-left pastel status badge */}
        <span
          className={`absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold shadow-xs backdrop-blur-sm ${badgeStyle}`}
        >
          {badgeLabel.includes('Mood') && <Sparkles className="h-3 w-3" />}
          {badgeLabel}
        </span>

        {/* Top-right heart vote / save button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.78 }}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(place.id);
          }}
          aria-label={isSaved ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
          className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm backdrop-blur-sm"
        >
          <Heart
            className={`h-4.5 w-4.5 transition-colors ${
              isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
            }`}
          />
        </motion.button>

        {/* Bottom-left category & opening hours chip */}
        <span className="absolute bottom-3 left-3.5 max-w-[56%] truncate rounded-full bg-[#0F172A]/80 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm sm:max-w-[64%]">
          {place.opening_hours}
        </span>

        {/* Bottom-right multi-photo & popularity pill */}
        <div className="absolute bottom-3 right-3.5 flex items-center gap-1.5">
          {(place.gallery_images?.length ?? 1) > 1 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#0F172A] shadow-2xs">
              <Images className="h-3 w-3 text-[#4F46E5]" />
              {place.gallery_images?.length} Foto
            </span>
          )}
          {place.popularity_tier === 'kurang_populer' && (
            <span className="rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              Hidden Gem
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Location & Rating Row */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1 truncate font-medium">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
            <span className="truncate">
              {place.city}, {place.province}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1 font-semibold text-[#0F172A]">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="tabular-nums">{place.rating.toFixed(1)}</span>
            <span className="tabular-nums font-normal text-slate-400">
              ({place.review_count.toLocaleString('id-ID')})
            </span>
          </div>
        </div>

        <h3 className="mt-2 line-clamp-1 font-display text-base font-bold text-[#0F172A] transition-colors group-hover:text-[#4F46E5] sm:text-lg">
          {place.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {place.description}
        </p>

        {place.why_visit && place.why_visit.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-indigo-100 bg-[#EEF2FF]/70 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
              Kenapa Layak Dikunjungi
            </span>
            <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug text-slate-700">
              {place.why_visit[0]}
            </p>
          </div>
        )}

        {place.menu_highlights && place.menu_highlights.length > 0 && (
          <div className="mt-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                <UtensilsCrossed className="h-3 w-3" />
                Menu Andalan
              </span>
              {place.menu_price_range && (
                <span className="tabular-nums text-[10px] font-bold text-amber-900">
                  {place.menu_price_range}
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-700">
              {place.menu_highlights
                .slice(0, 3)
                .map((m) => m.name)
                .join(' • ')}
              {place.menu_highlights.length > 3
                ? ` • +${place.menu_highlights.length - 3} menu`
                : ''}
            </p>
          </div>
        )}

        {/* Tags & Facilities */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {place.best_for?.slice(0, 1).map((typeLabel) => (
            <span
              key={typeLabel}
              className="rounded-full bg-[#0F172A] px-2.5 py-1 text-[10px] font-bold text-white"
            >
              {typeLabel}
            </span>
          ))}
          {facilityChips.slice(0, 3).map((chip) => {
            const Icon = chip.icon;
            return (
              <span
                key={chip.label}
                className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5]"
              >
                <Icon className="h-3 w-3" />
                {chip.label}
              </span>
            );
          })}
          {place.mood_tags
            .slice(0, Math.max(1, 3 - Math.min(3, facilityChips.length)))
            .map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#E2E8F0] bg-slate-50 px-2.5 py-1 text-[11px] font-medium capitalize text-slate-600"
              >
                #{tag}
              </span>
            ))}
        </div>

        {/* Distance micro-caption when relevant */}
        {showDistance && activeTab !== 'cafe' && place.distance_meters !== undefined && (
          <p className="mt-2 text-[11px] font-medium text-slate-400">
            ± {formatDistance(place.distance_meters)} dari titik pusat pilihan
          </p>
        )}

        {/* Footer: Price & Action Pills */}
        <div className="mt-auto border-t border-[#E2E8F0] pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[11px] font-medium text-slate-400">Mulai dari</span>
              <p className="tabular-nums font-display text-base font-bold text-[#0F172A]">
                {formatRupiah(place.price_per_person)}{' '}
                <span className="text-xs font-medium text-slate-500">/ orang</span>
              </p>
            </div>
            {place.reported_by && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                Laporan {place.reported_by}
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onViewDetail(place)}
              className="inline-flex flex-1 whitespace-nowrap items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-3 py-2 text-[11.5px] font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98] sm:px-3.5 sm:text-xs"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Lihat Detail</span>
            </button>

            <button
              type="button"
              onClick={() => onAddToItinerary(place)}
              className={`inline-flex flex-1 whitespace-nowrap items-center justify-center gap-1 rounded-full border px-3 py-2 text-[11.5px] font-semibold transition active:scale-[0.98] sm:px-3.5 sm:text-xs ${
                isAddedToTrip
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-[#0F172A] bg-white text-[#0F172A] hover:bg-[#EEF2FF] hover:border-[#4F46E5] hover:text-[#4F46E5]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAddedToTrip ? 'Di Itinerary' : '+ Itinerary'}</span>
            </button>

            {onThrowToVoting && activeTab === 'restoran' && (
              <button
                type="button"
                onClick={() => onThrowToVoting(place)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-2 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-100"
              >
                <Vote className="h-3.5 w-3.5" />
                <span>Lempar ke Voting</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
