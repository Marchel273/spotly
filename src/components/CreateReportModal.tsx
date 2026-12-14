'use client';

import React, { useState } from 'react';
import { X, Sparkles, MapPin, Wifi, PlugZap, Trees, Clock, Baby, Utensils } from 'lucide-react';
import type { Place, PlaceCategory } from '@/types/tripwe';

interface CreateReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: PlaceCategory;
  defaultReporter?: string;
  onSubmitReport: (input: {
    name: string;
    category: PlaceCategory;
    city: string;
    province: string;
    address: string;
    description: string;
    image_url: string;
    price_per_person: number;
    mood_tags: string[];
    facilities: Place['facilities'];
    opening_hours: string;
    reported_by: string;
  }) => Promise<void>;
}

const INDONESIAN_CITIES: Array<{ city: string; province: string }> = [
  { city: 'Yogyakarta', province: 'DI Yogyakarta' },
  { city: 'Bandung', province: 'Jawa Barat' },
  { city: 'Jakarta', province: 'DKI Jakarta' },
  { city: 'Makassar', province: 'Sulawesi Selatan' },
  { city: 'Medan', province: 'Sumatera Utara' },
  { city: 'Ubud', province: 'Bali' },
  { city: 'Sabang', province: 'Aceh' },
  { city: 'Merauke', province: 'Papua Selatan' },
];

const PHOTO_PRESETS: Record<PlaceCategory, string> = {
  cafe: '/images/cafe-jogja-wfc.jpg',
  restoran: '/images/resto-kampung-daun.jpg',
  wisata: '/images/wisata-lembang.jpg',
};

export default function CreateReportModal({
  isOpen,
  onClose,
  defaultCategory = 'cafe',
  defaultReporter = 'Marchelino',
  onSubmitReport,
}: CreateReportModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PlaceCategory>(defaultCategory);
  const [cityIndex, setCityIndex] = useState(0);
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('45000');
  const [openingHours, setOpeningHours] = useState('08:00 – 22:00 WIB');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [moodInput, setMoodInput] = useState('wfc, adem, estetik');
  const [reporter, setReporter] = useState(defaultReporter);

  const [wifi, setWifi] = useState(true);
  const [powerOutlets, setPowerOutlets] = useState(true);
  const [outdoor, setOutdoor] = useState(true);
  const [open24h, setOpen24h] = useState(false);
  const [kidsArea, setKidsArea] = useState(false);
  const [groupTable, setGroupTable] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedCity = INDONESIAN_CITIES[cityIndex] || INDONESIAN_CITIES[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const moodTags = moodInput
        .split(',')
        .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
        .filter(Boolean);

      await onSubmitReport({
        name,
        category,
        city: selectedCity.city,
        province: selectedCity.province,
        address: address || `Kawasan Pusat, ${selectedCity.city}`,
        description:
          description ||
          `${name} baru dibuka di ${selectedCity.city} dengan suasana nyaman untuk WFC maupun kumpul grup.`,
        image_url: imageUrl.trim() || PHOTO_PRESETS[category],
        price_per_person: Number(price) || 45000,
        mood_tags: moodTags,
        facilities: {
          wifi,
          wifi_mbps: wifi ? 150 : undefined,
          power_outlets: powerOutlets,
          outdoor,
          open_24h: open24h,
          kids_area: kidsArea,
          group_table: groupTable,
        },
        opening_hours: open24h ? 'Buka 24 Jam' : openingHours,
        reported_by: reporter || 'Traveler spotly',
      });
      setName('');
      setAddress('');
      setDescription('');
      setImageUrl('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl tripwe-scroll">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5" />
              Radar Komunitas Sabang – Merauke
            </span>
            <h2 className="mt-2 font-display text-xl font-bold text-[#0F172A]">
              Lapor Kafe / Resto Baru
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Bagikan spot yang baru buka agar langsung muncul live di feed spotly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E2E8F0] p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
            aria-label="Tutup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Nama Tempat *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Kedai Kopi Teduh Jogja"
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PlaceCategory)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              >
                <option value="cafe">Cafe Radar / WFC</option>
                <option value="restoran">Restoran Keluarga &amp; Grup</option>
                <option value="wisata">Destinasi Liburan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#4F46E5]" />
                Kota (Sabang – Merauke)
              </label>
              <select
                value={cityIndex}
                onChange={(e) => setCityIndex(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              >
                {INDONESIAN_CITIES.map((c, idx) => (
                  <option key={c.city} value={idx}>
                    {c.city} — {c.province}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Estimasi Harga / Orang (Rp)
              </label>
              <input
                type="number"
                min={5000}
                step={5000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Alamat Singkat</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Suroto No.12, Kotabaru"
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Jam Buka</label>
              <input
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                disabled={open24h}
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] disabled:bg-slate-50 focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Fasilitas &amp; WFC Highlights
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Wi-Fi Cepat', checked: wifi, set: setWifi, icon: Wifi },
                { label: 'Banyak Colokan', checked: powerOutlets, set: setPowerOutlets, icon: PlugZap },
                { label: 'Area Outdoor', checked: outdoor, set: setOutdoor, icon: Trees },
                { label: 'Buka 24 Jam', checked: open24h, set: setOpen24h, icon: Clock },
                { label: 'Area Anak', checked: kidsArea, set: setKidsArea, icon: Baby },
                { label: 'Meja Grup', checked: groupTable, set: setGroupTable, icon: Utensils },
              ].map((fac) => {
                const Icon = fac.icon;
                return (
                  <button
                    key={fac.label}
                    type="button"
                    onClick={() => fac.set(!fac.checked)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      fac.checked
                        ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                        : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {fac.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Tag Mood (pisahkan koma)
              </label>
              <input
                type="text"
                value={moodInput}
                onChange={(e) => setMoodInput(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Dilaporkan Oleh
              </label>
              <input
                type="text"
                value={reporter}
                onChange={(e) => setReporter(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Deskripsi Singkat &amp; Catatan
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan vibe-nya, kecepatan Wi-Fi, atau menu favorit..."
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              URL Foto (Opsional — otomatis pakai foto kurasi jika kosong)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#E2E8F0] px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#0F172A] px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? 'Mengirim ke Radar...' : 'Terbitkan ke Radar Live'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
