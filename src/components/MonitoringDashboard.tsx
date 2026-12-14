'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Activity,
  BarChart3,
  Coffee,
  Compass,
  Eye,
  Flame,
  Images,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { PlaceGridSkeleton } from '@/components/SkeletonLoaders';
import { formatDistance, formatRupiah } from '@/lib/format';
import {
  fetchMonitoringData,
  fetchPlacesQuery,
  updatePlaceMonitoring,
} from '@/lib/tripStore';
import type {
  MonitoringStatus,
  MonitoringSummary,
  Place,
  PlaceCategory,
  PopularityTier,
} from '@/types/tripwe';

interface MonitoringDashboardProps {
  onViewDetail: (place: Place) => void;
  onAddToItinerary: (place: Place) => void;
  onOpenReportModal: () => void;
  onNotify: (msg: string) => void;
}

const STATUS_META: Record<
  MonitoringStatus,
  { label: string; badgeClass: string }
> = {
  aktif: { label: 'Aktif Terpantau', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  ramai: { label: 'Ramai Pengunjung', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  sepi_nyaman: { label: 'Sepi & Nyaman', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  baru_buka: { label: 'Baru Buka', badgeClass: 'bg-indigo-50 text-[#4F46E5] border-indigo-200' },
  perlu_cek: { label: 'Perlu Cek Ulang', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const POPULARITY_META: Record<PopularityTier, { label: string; badgeClass: string }> = {
  populer: { label: 'Populer', badgeClass: 'bg-[#0F172A] text-white' },
  menengah: { label: 'Favorit Lokal', badgeClass: 'bg-[#EEF2FF] text-[#4F46E5]' },
  kurang_populer: { label: 'Kurang Populer • Hidden Gem', badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
};

export default function MonitoringDashboard({
  onViewDetail,
  onAddToItinerary,
  onOpenReportModal,
  onNotify,
}: MonitoringDashboardProps) {
  const [summary, setSummary] = useState<MonitoringSummary | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<PlaceCategory | 'all'>('all');
  const [popularity, setPopularity] = useState<PopularityTier | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<MonitoringStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'popularity_desc' | 'popularity_asc' | 'newest'>('popularity_desc');

  useEffect(() => {
    let cancelled = false;
    async function runMonitoringLoad() {
      const [monData, listData] = await Promise.all([
        fetchMonitoringData(),
        fetchPlacesQuery({
          category,
          popularity,
          status: statusFilter,
          search: search.trim() || undefined,
          sortBy,
          page,
          limit: 18,
        }),
      ]);
      if (cancelled) return;
      setSummary(monData.summary);
      setPlaces(listData.places);
      setTotal(listData.total);
      setTotalPages(listData.totalPages);
      setLoading(false);
    }
    void runMonitoringLoad();
    return () => {
      cancelled = true;
    };
  }, [category, popularity, statusFilter, search, sortBy, page]);

  async function handleManualRefresh() {
    setLoading(true);
    try {
      const [monData, listData] = await Promise.all([
        fetchMonitoringData(),
        fetchPlacesQuery({
          category,
          popularity,
          status: statusFilter,
          search: search.trim() || undefined,
          sortBy,
          page,
          limit: 18,
        }),
      ]);
      setSummary(monData.summary);
      setPlaces(listData.places);
      setTotal(listData.total);
      setTotalPages(listData.totalPages);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(placeId: string, nextStatus: MonitoringStatus) {
    const updated = await updatePlaceMonitoring(placeId, {
      monitoring_status: nextStatus,
      is_newly_opened: nextStatus === 'baru_buka',
    });
    if (updated) {
      setPlaces((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      onNotify(`Status "${updated.name}" diperbarui menjadi ${STATUS_META[nextStatus].label}`);
      const monData = await fetchMonitoringData();
      setSummary(monData.summary);
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-[1380px] space-y-8 px-4 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-gradient-to-br from-[#EEF2FF] via-white to-[#F8FAFC] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#4F46E5] shadow-2xs">
              <Activity className="h-3.5 w-3.5" />
              Backend Monitoring Live • Sabang – Merauke
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              Monitoring Tempat Liburan, Restoran &amp; Kafe Indonesia
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              Memantau ratusan titik wisata, kuliner, dan kafe WFC mulai dari destinasi paling{' '}
              <strong>Populer</strong> hingga yang <strong>Kurang Populer (Hidden Gem)</strong>{' '}
              lengkap dengan dokumentasi foto asli per tempat.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleManualRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sinkronkan</span>
            </button>
            <button
              type="button"
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#4F46E5]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Spot Baru</span>
            </button>
          </div>
        </div>

        {/* Live Backend KPI Cards */}
        {summary && (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Terpantau
              </span>
              <p className="tabular-nums mt-1 font-display text-2xl font-black text-[#0F172A]">
                {summary.total_places}
              </p>
              <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                <Images className="h-3.5 w-3.5" />
                {summary.multi_photo_count} tempat multi-foto
              </span>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                <Compass className="h-3.5 w-3.5" /> Wisata
              </span>
              <p className="tabular-nums mt-1 font-display text-2xl font-black text-[#0F172A]">
                {summary.by_category.wisata}
              </p>
              <span className="text-[11px] text-slate-500">Destinasi populer &amp; hidden gem</span>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-600">
                <Utensils className="h-3.5 w-3.5" /> Restoran
              </span>
              <p className="tabular-nums mt-1 font-display text-2xl font-black text-[#0F172A]">
                {summary.by_category.restoran}
              </p>
              <span className="text-[11px] text-slate-500">Kuliner keluarga &amp; warung</span>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                <Coffee className="h-3.5 w-3.5" /> Cafe Radar
              </span>
              <p className="tabular-nums mt-1 font-display text-2xl font-black text-[#0F172A]">
                {summary.by_category.cafe}
              </p>
              <span className="text-[11px] text-slate-500">WFC, roastery &amp; kedai kopi</span>
            </div>

            <div className="col-span-2 rounded-2xl border border-[#E2E8F0] bg-white p-4 lg:col-span-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <BarChart3 className="h-3.5 w-3.5 text-[#4F46E5]" /> Popularitas
              </span>
              <div className="mt-2 space-y-1 text-[11px] font-semibold">
                <div className="flex justify-between">
                  <span className="text-[#0F172A]">Populer</span>
                  <span className="tabular-nums text-[#4F46E5]">{summary.by_popularity.populer}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Favorit Lokal</span>
                  <span className="tabular-nums text-slate-700">{summary.by_popularity.menengah}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-700">Kurang Populer</span>
                  <span className="tabular-nums text-emerald-700">
                    {summary.by_popularity.kurang_populer}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <div className="flex flex-1 items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 focus-within:border-[#4F46E5] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#4F46E5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama tempat, kota, atau suasana di 300+ katalog..."
              className="w-full bg-transparent text-xs font-semibold text-[#0F172A] placeholder:text-slate-400 focus:outline-none sm:text-sm"
            />
          </div>

          {/* Sort & Status */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                setPage(1);
              }}
              aria-label="Urutkan berdasarkan"
              className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="popularity_desc">Urutkan: Paling Populer</option>
              <option value="popularity_asc">Urutkan: Kurang Populer / Sepi</option>
              <option value="newest">Urutkan: Terbaru Dilaporkan</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as MonitoringStatus | 'all');
                setPage(1);
              }}
              aria-label="Filter status monitoring"
              className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="all">Semua Status Monitoring</option>
              <option value="aktif">Aktif Terpantau</option>
              <option value="ramai">Ramai Pengunjung</option>
              <option value="sepi_nyaman">Sepi &amp; Nyaman</option>
              <option value="baru_buka">Baru Buka</option>
              <option value="perlu_cek">Perlu Cek Ulang</option>
            </select>
          </div>
        </div>

        {/* Category & Popularity Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua Kategori' },
                { id: 'wisata', label: 'Wisata' },
                { id: 'restoran', label: 'Restoran' },
                { id: 'cafe', label: 'Cafe' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  category === c.id
                    ? 'bg-[#0F172A] text-white'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua Popularitas' },
                { id: 'populer', label: 'Populer' },
                { id: 'menengah', label: 'Favorit Lokal' },
                { id: 'kurang_populer', label: 'Kurang Populer (Hidden Gem)' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPopularity(p.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  popularity === p.id
                    ? 'bg-[#4F46E5] text-white'
                    : 'border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {p.id === 'populer' && <Flame className="h-3 w-3" />}
                {p.id === 'kurang_populer' && <Sparkles className="h-3 w-3" />}
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span className="tabular-nums">
          Menampilkan <strong>{places.length}</strong> dari <strong>{total}</strong> tempat
          terfilter (Halaman {page} / {totalPages})
        </span>
      </div>

      {/* Monitoring Grid */}
      {loading ? (
        <PlaceGridSkeleton count={6} />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {places.map((place) => {
            const popTier = place.popularity_tier ?? 'menengah';
            const monStatus = place.monitoring_status ?? 'aktif';
            const galleryCount = place.gallery_images?.length ?? 1;

            return (
              <div
                key={place.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition hover:border-[#4F46E5]/35 hover:shadow-lg"
              >
                <div className="relative aspect-[16/10] w-full bg-slate-100">
                  <Image
                    src={place.image_url}
                    alt={place.name}
                    fill
                    className="object-cover"
                  />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-xs ${POPULARITY_META[popTier].badgeClass}`}
                  >
                    {POPULARITY_META[popTier].label}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-[#0F172A]/80 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
                    {place.category.toUpperCase()}
                  </span>
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                    <Images className="h-3 w-3 text-[#4F46E5]" />
                    {galleryCount} Foto
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate font-medium">
                      <MapPin className="h-3.5 w-3.5 text-[#4F46E5]" />
                      {place.city}, {place.province}
                    </span>
                    <span className="tabular-nums font-bold text-[#0F172A]">
                      Skor {place.popularity_score ?? 60}/100
                    </span>
                  </div>

                  <h3 className="mt-1.5 line-clamp-1 font-display text-base font-bold text-[#0F172A]">
                    {place.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{place.description}</p>

                  {/* Monitoring Status Selector */}
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_META[monStatus].badgeClass}`}
                    >
                      {STATUS_META[monStatus].label}
                    </span>
                    <select
                      value={monStatus}
                      onChange={(e) =>
                        handleStatusChange(place.id, e.target.value as MonitoringStatus)
                      }
                      aria-label={`Ubah status ${place.name}`}
                      className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-semibold text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                    >
                      <option value="aktif">Aktif</option>
                      <option value="ramai">Ramai</option>
                      <option value="sepi_nyaman">Sepi &amp; Nyaman</option>
                      <option value="baru_buka">Baru Buka</option>
                      <option value="perlu_cek">Perlu Cek</option>
                    </select>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
                    <span className="tabular-nums font-bold text-[#0F172A]">
                      {formatRupiah(place.price_per_person)}
                      {place.distance_meters !== undefined && (
                        <span className="ml-1.5 font-normal text-slate-400">
                          • {formatDistance(place.distance_meters)}
                        </span>
                      )}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail(place)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#4F46E5]"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Galeri</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToItinerary(place)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] hover:border-[#4F46E5] hover:text-[#4F46E5]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Trip</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 120, behavior: 'smooth' });
            }}
            className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <span className="tabular-nums rounded-full bg-[#EEF2FF] px-4 py-2 text-xs font-bold text-[#4F46E5]">
            Halaman {page} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 120, behavior: 'smooth' });
            }}
            className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
