'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  MapPin,
  BotMessageSquare,
  Wallet,
  Search,
  Navigation,
  Users,
} from 'lucide-react';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';
import type { DashboardTab } from '@/types/tripwe';

interface HeroSectionProps {
  activeTab: DashboardTab;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  selectedMood: string;
  onSelectMood: (mood: string) => void;
  maxBudget: string;
  onChangeMaxBudget: (budget: string) => void;
  maxDistanceMeters: number;
  onChangeMaxDistanceMeters: (meters: number) => void;
  onSearchClick: () => void;
  onAskMaiaSearch: () => void;
  onOpenTrai: () => void;
}

const HERO_CONTENT: Record<
  'liburan' | 'restoran' | 'cafe',
  {
    breadcrumb: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    image: string;
    ctaLabel: string;
  }
> = {
  liburan: {
    breadcrumb: 'Beranda • Yogyakarta • Jawa Tengah',
    titlePrefix: 'Rencanakan Liburan Impian Tanpa',
    titleHighlight: 'Drama.',
    subtitle:
      'Susun itinerary bareng teman, cocokkan destinasi lewat mood TRAI AI, dan pantau split budget dari Sabang sampai Merauke.',
    image: '/images/hero-liburan.jpg',
    ctaLabel: 'Cari Destinasi',
  },
  restoran: {
    breadcrumb: 'Beranda • Kuliner Nusantara • Indonesia',
    titlePrefix: 'Temukan Resto Keluarga & Grup Paling',
    titleHighlight: 'Hangat.',
    subtitle:
      'Dari pendopo bambu di tepi kolam koi hingga dining heritage, lempar kandidat ke voting grup dan lihat hasilnya live.',
    image: '/images/hero-restoran.jpg',
    ctaLabel: 'Cari Restoran',
  },
  cafe: {
    breadcrumb: 'Beranda • Cafe Radar • WFC Indonesia',
    titlePrefix: 'Radar Kafe WFC Terdekat & Baru',
    titleHighlight: 'Buka.',
    subtitle:
      'Urutkan kafe dari radius 250 m hingga 15 km lengkap dengan cek Wi-Fi kencang, banyak colokan, area outdoor, dan jam buka 24 jam.',
    image: '/images/hero-cafe.jpg',
    ctaLabel: 'Cari Kafe',
  },
};

export default function HeroSection({
  activeTab,
  selectedCity,
  onSelectCity,
  selectedMood,
  onSelectMood,
  maxBudget,
  onChangeMaxBudget,
  maxDistanceMeters,
  onChangeMaxDistanceMeters,
  onSearchClick,
  onAskMaiaSearch,
  onOpenTrai,
}: HeroSectionProps) {
  const key = activeTab === 'restoran' ? 'restoran' : activeTab === 'cafe' ? 'cafe' : 'liburan';
  const content = HERO_CONTENT[key];
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  return (
    <section ref={heroRef} className="mx-auto mt-4 max-w-[1380px] px-4 sm:px-6 lg:px-8">
      <div className="relative">
        {/* Widescreen Hero Canvas */}
        <div className="relative overflow-hidden rounded-[28px] border border-[#E2E8F0] bg-[#EEF2FF] shadow-sm">
          {/* Background Right Scenic Image with Scroll Parallax + Soft Lavender Left Gradient Mask */}
          <div className="absolute inset-0 overflow-hidden">
            <motion.div style={{ y: imageY, scale: imageScale }} className="relative h-full w-full">
              <Image
                src={content.image}
                alt={content.titlePrefix}
                fill
                priority
                className="object-cover object-right"
              />
            </motion.div>
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, #EEF2FF 0%, #EEF2FF 36%, rgba(238,242,255,0.88) 54%, rgba(248,250,252,0.32) 78%, rgba(15,23,42,0.18) 100%)',
              }}
            />
          </div>

          {/* Hero Inner Content with Orchestrated Timeline */}
          <div className="relative z-10 flex min-h-[340px] flex-col justify-between gap-8 px-6 pb-16 pt-8 sm:px-10 lg:min-h-[390px] lg:flex-row lg:items-start lg:px-12 lg:pb-24 lg:pt-10">
            {/* Left Copy Column */}
            <motion.div
              key={key}
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.08 } },
              }}
              className="max-w-xl"
            >
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: TRIPWE_EASE } },
                }}
                className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#4F46E5] shadow-2xs backdrop-blur-sm"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{content.breadcrumb}</span>
              </motion.div>

              <motion.h1
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: TRIPWE_EASE } },
                }}
                className="mt-5 font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[46px]"
              >
                {content.titlePrefix}{' '}
                <span className="text-[#4F46E5]">{content.titleHighlight}</span>
              </motion.h1>

              <motion.p
                variants={{
                  hidden: { opacity: 0, y: 14 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: TRIPWE_EASE } },
                }}
                className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base"
              >
                {content.subtitle}
              </motion.p>

              {/* Micro stats + TRAI trigger */}
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: TRIPWE_EASE } },
                }}
                className="mt-6 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600"
              >
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenTrai}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[#4F46E5] shadow-2xs transition hover:bg-[#EEF2FF]"
                >
                  <BotMessageSquare className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>98% Akurasi Mood TRAI AI</span>
                </motion.button>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3.5 py-1.5 shadow-2xs">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Sabang – Merauke Terkurasi</span>
                </span>
              </motion.div>
            </motion.div>

            {/* Right Column: Top-Right Social Proof Pill */}
            <motion.div
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.15, ease: TRIPWE_EASE }}
              className="flex flex-col items-start gap-3 lg:items-end"
            >
              <div className="inline-flex items-center gap-2.5 rounded-full border border-white/80 bg-white/95 py-1.5 pl-2 pr-4 shadow-md backdrop-blur-sm">
                <div className="flex -space-x-2">
                  {[
                    { init: 'M', bg: 'bg-[#4F46E5]' },
                    { init: 'N', bg: 'bg-sky-500' },
                    { init: 'R', bg: 'bg-emerald-500' },
                    { init: 'A', bg: 'bg-amber-500' },
                  ].map((av) => (
                    <span
                      key={av.init}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white ring-2 ring-white ${av.bg}`}
                    >
                      {av.init}
                    </span>
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#0F172A]">
                  Dipercaya oleh <span className="font-bold text-[#4F46E5]">25k+</span> Traveler Happy
                </span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Overlapping Bottom Center Pill Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.22, ease: TRIPWE_EASE }}
          className="relative z-20 mx-auto -mt-9 max-w-5xl px-2 sm:px-6"
        >
          <div className="flex flex-col items-stretch gap-2 rounded-3xl border border-[#E2E8F0] bg-white p-2.5 shadow-xl lg:flex-row lg:items-center lg:rounded-full lg:p-2">
            {/* Segment 1: Location / Distance */}
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
              {activeTab === 'cafe' ? (
                <Navigation className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              ) : (
                <MapPin className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              )}
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {activeTab === 'cafe' ? 'Kota & Radius Radar' : 'Lokasi Indonesia'}
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedCity}
                    onChange={(e) => onSelectCity(e.target.value)}
                    aria-label="Pilih Kota"
                    className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                  >
                    <option value="Semua Kota">Semua Kota (Sabang–Merauke)</option>
                    <option value="Yogyakarta">Yogyakarta</option>
                    <option value="Bandung">Bandung</option>
                    <option value="Jakarta">Jakarta</option>
                    <option value="Makassar">Makassar</option>
                    <option value="Medan">Medan</option>
                    <option value="Ubud">Ubud, Bali</option>
                    <option value="Sabang">Sabang, Aceh</option>
                    <option value="Merauke">Merauke, Papua</option>
                  </select>
                  {activeTab === 'cafe' && (
                    <select
                      value={maxDistanceMeters}
                      onChange={(e) => onChangeMaxDistanceMeters(Number(e.target.value))}
                      aria-label="Radius Jarak"
                      className="shrink-0 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-bold text-[#4F46E5] focus:outline-none"
                    >
                      <option value={500}>≤ 500 m</option>
                      <option value={2000}>≤ 2 km</option>
                      <option value={5000}>≤ 5 km</option>
                      <option value={15000}>≤ 15 km</option>
                      <option value={25000000}>Semua Jarak</option>
                    </select>
                  )}
                </div>
              </div>
            </div>

            <div className="hidden h-8 w-px bg-[#E2E8F0] lg:block" />

            {/* Segment 2: Mood / Vibe */}
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
              <BotMessageSquare className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Mood &amp; Suasana
                </span>
                <input
                  type="text"
                  value={selectedMood}
                  onChange={(e) => onSelectMood(e.target.value)}
                  placeholder="cth: tenang, wfc, adem, keluarga..."
                  className="w-full bg-transparent text-xs font-bold text-[#0F172A] placeholder:font-medium placeholder:text-slate-400 focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="hidden h-8 w-px bg-[#E2E8F0] lg:block" />

            {/* Segment 3: Budget */}
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
              <Wallet className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Budget / Orang
                </span>
                <select
                  value={maxBudget}
                  onChange={(e) => onChangeMaxBudget(e.target.value)}
                  aria-label="Pilih Budget"
                  className="tabular-nums w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                >
                  <option value="">Semua Budget</option>
                  <option value="50000">≤ Rp 50.000 / orang</option>
                  <option value="100000">≤ Rp 100.000 / orang</option>
                  <option value="200000">≤ Rp 200.000 / orang</option>
                </select>
              </div>
            </div>

            {/* Action Pills: Tanya TRAI + Primary Search */}
            <div className="flex items-center gap-2 pt-1 lg:pt-0">
              <button
                type="button"
                onClick={onAskMaiaSearch}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#4F46E5]/30 bg-[#EEF2FF] px-4 py-3 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-100"
                title="Cocokkan input di atas dengan TRAI AI"
              >
                <BotMessageSquare className="h-3.5 w-3.5" />
                <span>Tanya TRAI</span>
              </button>

              <button
                type="button"
                onClick={onSearchClick}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#4F46E5] px-6 py-3 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 active:scale-[0.98] sm:text-sm lg:flex-none"
              >
                <Search className="h-4 w-4" />
                <span>{content.ctaLabel}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
