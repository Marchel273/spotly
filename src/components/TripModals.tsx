'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  X,
  MapPin,
  Star,
  Clock,
  Plus,
  Vote,
  ExternalLink,
  Heart,
  Trash2,
  Calendar,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Images,
  Activity,
  CheckCircle2,
  UtensilsCrossed,
} from 'lucide-react';
import { formatDistance, formatRupiah } from '@/lib/format';
import { updatePlaceMonitoring } from '@/lib/tripStore';
import type { MonitoringStatus, Place } from '@/types/tripwe';

export function PlaceDetailModal({
  place,
  onClose,
  onAddToItinerary,
  onThrowToVoting,
  onPlaceUpdated,
}: {
  place: Place | null;
  onClose: () => void;
  onAddToItinerary: (place: Place) => void;
  onThrowToVoting?: (place: Place) => void;
  onPlaceUpdated?: (updated: Place) => void;
}) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [savingPatch, setSavingPatch] = useState(false);

  if (!place) return null;

  const gallery =
    place.gallery_images && place.gallery_images.length > 0
      ? place.gallery_images
      : [place.image_url];
  const safePhotoIdx = photoIdx % gallery.length;
  const activePhoto = gallery[safePhotoIdx];
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;

  async function handleAddGalleryPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!place || !newPhotoUrl.trim()) return;
    setSavingPatch(true);
    try {
      const updated = await updatePlaceMonitoring(place.id, {
        add_gallery_image: newPhotoUrl.trim(),
      });
      if (updated) {
        onPlaceUpdated?.(updated);
        setPhotoIdx((updated.gallery_images?.length ?? 1) - 1);
        setNewPhotoUrl('');
      }
    } finally {
      setSavingPatch(false);
    }
  }

  async function handleStatusChange(nextStatus: MonitoringStatus) {
    if (!place) return;
    setSavingPatch(true);
    try {
      const updated = await updatePlaceMonitoring(place.id, {
        monitoring_status: nextStatus,
        is_newly_opened: nextStatus === 'baru_buka',
      });
      if (updated) {
        onPlaceUpdated?.(updated);
      }
    } finally {
      setSavingPatch(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl tripwe-scroll">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
          <Image src={activePhoto} alt={place.name} fill className="object-cover" />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-white/95 p-2 text-[#0F172A] shadow-md hover:bg-white"
            aria-label="Tutup detail"
          >
            <X className="h-4 w-4" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setPhotoIdx((safePhotoIdx - 1 + gallery.length) % gallery.length)}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#0F172A] shadow-md hover:bg-white"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPhotoIdx((safePhotoIdx + 1) % gallery.length)}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#0F172A] shadow-md hover:bg-white"
                aria-label="Foto berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          <span className="absolute bottom-4 left-4 rounded-full bg-[#0F172A]/85 px-3.5 py-1 text-xs font-semibold text-white">
            {place.category.toUpperCase()} • {place.city}
          </span>
          <span className="tabular-nums absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0F172A] shadow-xs">
            <Images className="h-3.5 w-3.5 text-[#4F46E5]" />
            Foto {safePhotoIdx + 1} / {gallery.length}
          </span>
        </div>

        {/* Multi-Photo Thumbnail Strip + Add Photo */}
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setPhotoIdx(idx)}
                  className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    idx === safePhotoIdx
                      ? 'border-[#4F46E5] shadow-sm'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <Image src={imgUrl} alt={`${place.name} ${idx + 1}`} fill className="object-cover" />
                </button>
              ))}
            </div>

            <form onSubmit={handleAddGalleryPhoto} className="flex items-center gap-1.5">
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Tambah URL foto tempat..."
                className="w-44 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-[11px] focus:border-[#4F46E5] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingPatch || !newPhotoUrl.trim()}
                className="rounded-full bg-[#0F172A] px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-40"
              >
                + Foto
              </button>
            </form>
          </div>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">{place.name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <MapPin className="h-4 w-4 text-[#4F46E5]" />
                <span>{place.address}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#4F46E5]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="tabular-nums">{place.rating.toFixed(1)}</span>
              <span className="tabular-nums font-medium text-slate-500">
                ({place.review_count.toLocaleString('id-ID')} ulasan)
              </span>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{place.description}</p>

          {place.why_visit && place.why_visit.length > 0 && (
            <div className="mt-4 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-[#EEF2FF]/90 via-white to-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#4F46E5]" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Kenapa Tempat Ini Layak Dikunjungi
                  </h3>
                </div>
                {place.best_for && place.best_for.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {place.best_for.map((label) => (
                      <span
                        key={label}
                        className="rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[10px] font-bold text-white"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <ul className="mt-3 space-y-2">
                {place.why_visit.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {place.menu_highlights && place.menu_highlights.length > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-white to-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UtensilsCrossed className="h-4 w-4 text-amber-700" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Menu Favorit &amp; Daftar Harga
                  </h3>
                </div>
                {place.menu_price_range && (
                  <span className="tabular-nums rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-bold text-amber-900">
                    Kisaran {place.menu_price_range}
                  </span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {place.menu_highlights.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex flex-col justify-between gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5"
                  >
                    <p className="text-xs font-bold leading-snug text-[#0F172A]">{item.name}</p>
                    {(item.category || item.price) && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          {item.category ?? 'Menu'}
                        </span>
                        {item.price && (
                          <span className="tabular-nums shrink-0 rounded-full bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5]">
                            {item.price}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
            <div>
              <span className="text-[11px] font-semibold text-slate-400">Estimasi Biaya</span>
              <p className="tabular-nums font-display text-base font-bold text-[#0F172A]">
                {formatRupiah(place.price_per_person)} / orang
              </p>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400">Jam Operasional</span>
              <p className="flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                <Clock className="h-3.5 w-3.5 text-[#4F46E5]" />
                {place.opening_hours}
              </p>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400">Jarak Radar</span>
              <p className="text-xs font-bold text-[#0F172A]">
                {place.distance_meters !== undefined
                  ? `${formatDistance(place.distance_meters)} dari pusat kota`
                  : `${place.city}, ${place.province}`}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {place.mood_tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-semibold capitalize text-[#4F46E5]"
              >
                #{tag}
              </span>
            ))}
            {place.facilities.wifi && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Wi-Fi {place.facilities.wifi_mbps ? `${place.facilities.wifi_mbps} Mbps` : 'Cepat'}
              </span>
            )}
            {place.facilities.power_outlets && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Banyak Colokan
              </span>
            )}
            {place.facilities.outdoor && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Area Outdoor
              </span>
            )}
            {place.facilities.kids_area && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Ramah Anak
              </span>
            )}
            {place.facilities.heated_pool && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Kolam Air Hangat
              </span>
            )}
            {place.facilities.spa && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Spa &amp; Wellness
              </span>
            )}
            {place.facilities.scenic_view && (
              <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-slate-700">
                Pemandangan Alam
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#EEF2FF]/50 px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <Activity className="h-4 w-4 text-[#4F46E5]" />
              <span className="font-bold text-[#0F172A]">Status Monitoring:</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5]">
                {place.popularity_tier === 'populer'
                  ? 'Populer'
                  : place.popularity_tier === 'kurang_populer'
                    ? 'Kurang Populer (Hidden Gem)'
                    : 'Favorit Lokal'}
              </span>
            </div>
            <select
              value={place.monitoring_status ?? 'aktif'}
              disabled={savingPatch}
              onChange={(e) => handleStatusChange(e.target.value as MonitoringStatus)}
              aria-label="Update status monitoring"
              className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-bold text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="aktif">Aktif Terpantau</option>
              <option value="ramai">Ramai Pengunjung</option>
              <option value="sepi_nyaman">Sepi &amp; Nyaman</option>
              <option value="baru_buka">Baru Buka</option>
              <option value="perlu_cek">Perlu Cek Ulang</option>
            </select>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#4F46E5]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Buka Lokasi di Maps</span>
            </a>

            <div className="flex flex-wrap gap-2">
              {onThrowToVoting && place.category === 'restoran' && (
                <button
                  type="button"
                  onClick={() => {
                    onThrowToVoting(place);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-4 py-2.5 text-xs font-bold text-[#4F46E5] hover:bg-indigo-100"
                >
                  <Vote className="h-4 w-4" />
                  <span>Lempar ke Voting</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onAddToItinerary(place);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                <span>Masukkan ke Itinerary</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SavedWishlistDrawer({
  isOpen,
  onClose,
  savedPlaces,
  onRemoveSaved,
  onAddToItinerary,
}: {
  isOpen: boolean;
  onClose: () => void;
  savedPlaces: Place[];
  onRemoveSaved: (id: string) => void;
  onAddToItinerary: (place: Place) => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] p-5">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Tempat Tersimpan ({savedPlaces.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E2E8F0] p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Tutup wishlist"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5 tripwe-scroll">
          {savedPlaces.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E8F0] p-8 text-center">
              <p className="text-sm font-semibold text-slate-600">Belum ada tempat tersimpan.</p>
              <p className="mt-1 text-xs text-slate-400">
                Klik ikon hati di kartu wisata, restoran, atau kafe untuk menyimpannya di sini.
              </p>
            </div>
          ) : (
            savedPlaces.map((place) => (
              <div
                key={place.id}
                className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] p-3"
              >
                <Image
                  src={place.image_url}
                  alt={place.name}
                  width={64}
                  height={64}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-[#0F172A]">
                    {place.name}
                  </p>
                  <p className="tabular-nums text-xs text-slate-500">
                    {place.city} • {formatRupiah(place.price_per_person)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAddToItinerary(place)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3 w-3" />
                      <span>+ Itinerary</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(place.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function CreateTripModal({
  isOpen,
  onClose,
  activeInviteCode,
  onCreateTrip,
  onOpenExistingTrip,
}: {
  isOpen: boolean;
  onClose: () => void;
  activeInviteCode: string;
  onCreateTrip: (input: {
    title: string;
    destination_city: string;
    start_date: string;
    end_date: string;
  }) => Promise<void>;
  onOpenExistingTrip: (inviteCode: string) => void;
}) {
  const [title, setTitle] = useState('Trip Jogja Akhir Pekan');
  const [city, setCity] = useState('Yogyakarta');
  const [startDate, setStartDate] = useState('2026-12-12');
  const [endDate, setEndDate] = useState('2026-12-14');
  const [creating, setCreating] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await onCreateTrip({
        title: title.trim() || `Trip ${city}`,
        destination_city: city,
        start_date: startDate,
        end_date: endDate,
      });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5" />
              Workspace Kolaboratif Real-Time
            </span>
            <h2 className="mt-2 font-display text-xl font-bold text-[#0F172A]">
              Buat atau Lanjutkan Trip Grup
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E2E8F0] p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Tutup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shortcut to Active Demo Trip */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-[#EEF2FF]/70 p-4">
          <div>
            <p className="text-xs font-bold text-[#4F46E5]">Workspace Aktif ({activeInviteCode})</p>
            <p className="text-xs text-slate-600">
              Langsung lanjutkan jadwal, drag-and-drop &amp; peta rute yang sudah disiapkan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenExistingTrip(activeInviteCode)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            <span>Buka</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-[#E2E8F0] pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Atau Buat Trip Baru
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Judul Trip</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Kota Tujuan</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="Yogyakarta">Yogyakarta</option>
              <option value="Bandung">Bandung</option>
              <option value="Jakarta">Jakarta</option>
              <option value="Makassar">Makassar</option>
              <option value="Medan">Medan</option>
              <option value="Ubud">Ubud, Bali</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#0F172A]">
                <Calendar className="h-3.5 w-3.5 text-[#4F46E5]" /> Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#0F172A]">
                <Calendar className="h-3.5 w-3.5 text-[#4F46E5]" /> Selesai
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#E2E8F0] px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-full bg-[#0F172A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {creating ? 'Membuat Workspace...' : 'Buat & Buka Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
