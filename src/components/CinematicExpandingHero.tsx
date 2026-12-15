'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  Bookmark,
  BotMessageSquare,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Megaphone,
  Plus,
  Search,
  User,
  Vote,
} from 'lucide-react';
import SpotlyLogo from '@/components/SpotlyLogo';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';
import { CINEMATIC_SLIDES_BY_TAB, type CinematicSlide } from '@/data/heroSlides';
import type { DashboardTab, Place } from '@/types/tripwe';

export type { CinematicSlide };

const SLIDE_DURATION_MS = 6000;

interface CinematicExpandingHeroProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onOpenTraiModal: () => void;
  onFocusSearchBar: () => void;
  onOpenSaved: () => void;
  savedIds: string[];
  onToggleSave: (placeId: string) => void;
  onAddToItinerary: (place: Place) => void;
  onThrowToVoting: (place: Place) => void;
  onViewDetail: (place: Place) => void;
  onPrimaryCta: () => void;
  nickname: string;
  onUpdateNickname: (name: string) => void;
  activeInviteCode: string;
  isModalOpen?: boolean;
}

const NAV_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'liburan', label: 'LIBURAN' },
  { id: 'restoran', label: 'RESTORAN' },
  { id: 'cafe', label: 'CAFE RADAR' },
  { id: 'monitoring', label: 'MONITORING' },
  { id: 'maia', label: 'TRAI AI' },
];

export default function CinematicExpandingHero({
  activeTab,
  onSelectTab,
  onOpenTraiModal,
  onFocusSearchBar,
  onOpenSaved,
  savedIds,
  onToggleSave,
  onAddToItinerary,
  onThrowToVoting,
  onViewDetail,
  onPrimaryCta,
  nickname,
  onUpdateNickname,
  activeInviteCode,
  isModalOpen = false,
}: CinematicExpandingHeroProps) {
  const tabKey = activeTab === 'restoran' ? 'restoran' : activeTab === 'cafe' ? 'cafe' : 'liburan';
  const slides = CINEMATIC_SLIDES_BY_TAB[tabKey];

  const [indicesByTab, setIndicesByTab] = useState<Record<'liburan' | 'restoran' | 'cafe', number>>({
    liburan: 0,
    restoran: 0,
    cafe: 0,
  });
  const [prevSlide, setPrevSlide] = useState<CinematicSlide>(slides[0]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [draftName, setDraftName] = useState(nickname);

  const safeIndex = (indicesByTab[tabKey] ?? 0) % slides.length;
  const activeSlide = slides[safeIndex];
  const safePrevSlide = prevSlide || activeSlide;

  const queueSlides = useMemo(
    () => [1, 2, 3].map((offset) => slides[(safeIndex + offset) % slides.length]),
    [slides, safeIndex]
  );

  const goToIndex = useCallback(
    (nextIndex: number) => {
      setPrevSlide(slides[safeIndex]);
      const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
      setIndicesByTab((prev) => ({ ...prev, [tabKey]: normalized }));
      setElapsedMs(0);
    },
    [safeIndex, slides, tabKey]
  );

  const handleNext = useCallback(() => {
    goToIndex(safeIndex + 1);
  }, [goToIndex, safeIndex]);

  const handlePrev = useCallback(() => {
    goToIndex(safeIndex - 1);
  }, [goToIndex, safeIndex]);

  // 6-second auto-advance timer; pauses on hover or when TRAI modal is open
  useEffect(() => {
    if (isHovered || isModalOpen) return;
    const timer = setInterval(() => {
      setElapsedMs((prev) => {
        if (prev + 60 >= SLIDE_DURATION_MS) {
          setPrevSlide(slides[safeIndex]);
          setIndicesByTab((prevIdx) => ({
            ...prevIdx,
            [tabKey]: ((prevIdx[tabKey] ?? 0) + 1) % slides.length,
          }));
          return 0;
        }
        return prev + 60;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [isHovered, isModalOpen, safeIndex, slides, tabKey]);

  const progressPercent = Math.min(100, (elapsedMs / SLIDE_DURATION_MS) * 100);
  const ctaPillLabel =
    activeTab === 'restoran' ? 'Buat Voting' : activeTab === 'cafe' ? 'Lapor Kafe' : 'Buat Trip';
  const CtaIcon =
    activeTab === 'restoran' ? Vote : activeTab === 'cafe' ? Megaphone : Plus;
  const isBookmarked = savedIds.includes(activeSlide.place.id);

  return (
    <section
      aria-label="Cinematic Expanding Hero spotly"
      className="relative h-[100svh] min-h-[600px] max-h-[880px] w-full overflow-hidden bg-slate-950 select-none sm:h-screen sm:min-h-[700px] sm:max-h-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 1. TOP AUTO-PROGRESS BAR (3px Amber #F59E0B) */}
      <div className="absolute left-0 right-0 top-0 z-40 h-[3px] bg-white/15">
        <div
          className="h-full bg-[#F59E0B] transition-[width] duration-75 ease-linear shadow-[0_0_10px_rgba(245,158,11,0.75)]"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Preload next queued slides & lead slides of all tabs silently */}
      <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
        {queueSlides.map((s) => (
          <Image key={`preload-${tabKey}-${s.id}`} src={s.image} alt="" width={32} height={32} priority />
        ))}
        {(['liburan', 'restoran', 'cafe'] as const).map((k) => (
          <Image
            key={`preload-lead-${k}`}
            src={CINEMATIC_SLIDES_BY_TAB[k][0].image}
            alt=""
            width={32}
            height={32}
            priority
          />
        ))}
      </div>

      <LayoutGroup id="cinematic-hero">
        {/* 2. FULL-BLEED CINEMATIC BACKGROUND + SMOOTH DARK CROSSFADE */}
        <div className="absolute inset-0 z-0 bg-slate-950">
          {/* Stable previous slide base so background never flashes blank or white during switch */}
          <Image
            src={safePrevSlide.image}
            alt=""
            fill
            priority
            className="object-cover object-center"
          />

          {/* Active slide expands or crossfades smoothly over dark slate base */}
          <AnimatePresence initial={false}>
            <motion.div
              key={`${tabKey}-bg-${activeSlide.id}`}
              layoutId={`cinematic-card-${tabKey}-${activeSlide.id}`}
              initial={{ opacity: 0.15 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: TRIPWE_EASE }}
              className="absolute inset-0 z-[1] overflow-hidden"
            >
              <Image
                src={activeSlide.image}
                alt={`${activeSlide.line1} ${activeSlide.line2}`}
                fill
                priority
                className="object-cover object-center"
              />
            </motion.div>
          </AnimatePresence>

          {/* Dark Left Cinematic Gradient & Subtle Top/Bottom Vignette */}
          <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-black/75 via-black/35 to-black/15" />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-32 bg-gradient-to-b from-black/55 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-44 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
        </div>

        {/* 3. TRANSPARENT OVERLAID NAVBAR */}
        <header className="relative z-30 mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:h-20 sm:gap-4 sm:px-8 lg:px-12">
          {/* Left: spotly Transparent Logo */}
          <button
            type="button"
            onClick={() => {
              setPrevSlide(activeSlide);
              setIndicesByTab((prevIdx) => ({ ...prevIdx, liburan: 0 }));
              setElapsedMs(0);
              onSelectTab('liburan');
            }}
            aria-label="spotly Beranda"
            className="group flex shrink-0 items-center text-left focus:outline-none"
          >
            <SpotlyLogo
              variant="mono-white"
              height={32}
              className="h-[26px] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform group-hover:scale-[1.03] sm:h-[32px]"
            />
          </button>

          {/* Center-Right: Uppercase Navigation with 3px Amber Bar ABOVE Active Tab */}
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Navigasi Hero">
            {NAV_TABS.map((item) => {
              const isActive =
                item.id === 'maia'
                  ? activeTab === 'maia'
                  : item.id === 'monitoring'
                    ? activeTab === 'monitoring'
                    : tabKey === item.id && activeTab !== 'maia' && activeTab !== 'monitoring';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'maia') {
                      onOpenTraiModal();
                    } else if (item.id === 'monitoring') {
                      onSelectTab('monitoring');
                    } else {
                      const nextKey =
                        item.id === 'restoran' ? 'restoran' : item.id === 'cafe' ? 'cafe' : 'liburan';
                      setPrevSlide(activeSlide);
                      setIndicesByTab((prevIdx) => ({ ...prevIdx, [nextKey]: 0 }));
                      setElapsedMs(0);
                      onSelectTab(item.id);
                    }
                  }}
                  className={`relative flex shrink-0 items-center gap-1.5 py-2 text-[11px] font-bold uppercase tracking-[0.2em] transition-colors ${
                    isActive ? 'text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="cinematic-nav-amber-bar"
                      className="absolute -top-1 left-0 right-0 h-[3px] rounded-full bg-[#F59E0B]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  {item.id === 'maia' && <BotMessageSquare className="h-3.5 w-3.5 text-[#F59E0B]" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Far Right: Search Icon, Wishlist/User Profile Icons, Compact Pill CTA */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link
              href={`/trip/${activeInviteCode}`}
              className="hidden rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-md transition hover:bg-white/20 xl:inline-flex"
            >
              Workspace {activeInviteCode}
            </Link>

            <button
              type="button"
              onClick={onFocusSearchBar}
              aria-label="Cari mood atau buka pencarian"
              title="Pencarian Mood & Lokasi"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:border-white/60 hover:bg-white/20 sm:h-9 sm:w-9"
            >
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSaved}
              aria-label="Wishlist Tersimpan"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:border-white/60 hover:bg-white/20 sm:h-9 sm:w-9"
            >
              <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${savedIds.length > 0 ? 'fill-rose-400 text-rose-400' : ''}`} />
              {savedIds.length > 0 && (
                <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[9px] font-bold text-slate-950">
                  {savedIds.length}
                </span>
              )}
            </button>

            {/* User Profile Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDraftName(nickname);
                  setProfileMenuOpen((v) => !v);
                }}
                aria-label="Profil Pengguna"
                title={`Profil: ${nickname}`}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:border-white/60 hover:bg-white/20 sm:h-9 sm:w-9"
              >
                <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-[#0F172A] shadow-2xl">
                  <p className="text-xs font-bold">Nama Panggilan Tamu</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Aktif sebagai <strong>{nickname}</strong>
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onUpdateNickname(draftName);
                      setProfileMenuOpen(false);
                    }}
                    className="mt-2.5 flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] px-3 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      OK
                    </button>
                  </form>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onPrimaryCta}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#0F172A] shadow-lg transition hover:bg-[#F59E0B] hover:text-white active:scale-95 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs"
            >
              <CtaIcon className="h-3.5 w-3.5" />
              <span>{ctaPillLabel}</span>
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip inside Hero */}
        <div className="no-scrollbar relative z-30 flex items-center gap-1.5 overflow-x-auto px-4 pb-2 lg:hidden">
          {NAV_TABS.map((item) => {
            const isActive =
              item.id !== 'maia' &&
              (item.id === 'monitoring'
                ? activeTab === 'monitoring'
                : tabKey === item.id && activeTab !== 'monitoring');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'maia') onOpenTraiModal();
                  else if (item.id === 'monitoring') onSelectTab('monitoring');
                  else {
                    const nextKey =
                      item.id === 'restoran' ? 'restoran' : item.id === 'cafe' ? 'cafe' : 'liburan';
                    setPrevSlide(activeSlide);
                    setIndicesByTab((prevIdx) => ({ ...prevIdx, [nextKey]: 0 }));
                    setElapsedMs(0);
                    onSelectTab(item.id);
                  }
                }}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] backdrop-blur-md transition ${
                  isActive
                    ? 'bg-[#F59E0B] text-slate-950'
                    : 'border border-white/30 bg-white/10 text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Side Floating Prev / Next Edge Buttons (Tablet & Desktop only so mobile copy isn't overlapped) */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Slide sebelumnya"
          className="hidden md:flex absolute left-4 top-1/2 z-30 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:border-[#F59E0B] hover:bg-black/55 active:scale-95 lg:left-5 lg:h-12 lg:w-12"
        >
          <ChevronLeft className="h-5 w-5 lg:h-6 lg:w-6" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Slide berikutnya"
          className="hidden md:flex absolute right-4 top-1/2 z-30 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:border-[#F59E0B] hover:bg-black/55 active:scale-95 lg:right-5 lg:h-12 lg:w-12"
        >
          <ChevronRight className="h-5 w-5 lg:h-6 lg:w-6" />
        </button>

        {/* 4. HERO BODY LAYOUT: LEFT STAGGERED CONTENT + RIGHT-BOTTOM QUEUE */}
        <div className="relative z-20 mx-auto flex h-[calc(100%-6.25rem)] max-w-[1440px] flex-col justify-between px-5 pb-6 pt-3 sm:h-[calc(100%-5rem)] sm:px-14 sm:pb-8 sm:pt-6 lg:flex-row lg:items-end lg:px-24 lg:pb-12">
          {/* LEFT CONTENT: Vertically Centered Max-W-XL */}
          <div className="my-auto max-w-xl lg:pb-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${tabKey}-text-${activeSlide.id}`}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.08 } },
                  exit: { opacity: 0, transition: { duration: 0.16 } },
                }}
              >
                {/* 1. Short White Accent Line */}
                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: 28 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.45, ease: TRIPWE_EASE },
                    },
                  }}
                  className="mb-3 h-[2px] w-6 bg-white"
                />

                {/* 2. Location / Distance Subtitle + Optional Badge */}
                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: 28 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.48, ease: TRIPWE_EASE },
                    },
                  }}
                  className="flex flex-wrap items-center gap-2.5"
                >
                  <span className="text-sm font-medium text-white/90 sm:text-base">
                    {activeSlide.subtitle}
                  </span>
                  {activeSlide.badge && (
                    <span className="rounded-full border border-[#F59E0B]/60 bg-[#F59E0B]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#FCD34D] backdrop-blur-sm">
                      {activeSlide.badge}
                    </span>
                  )}
                </motion.div>

                {/* 3. Giant 2-Line Uppercase Condensed Headline */}
                <motion.h1
                  variants={{
                    hidden: { opacity: 0, y: 28 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.55, ease: TRIPWE_EASE },
                    },
                  }}
                  className="mt-2.5 font-display text-[38px] font-black uppercase leading-[0.96] tracking-tight text-white sm:mt-3 sm:text-6xl lg:text-[68px]"
                >
                  <span className="block">{activeSlide.line1}</span>
                  <span className="block">{activeSlide.line2}</span>
                </motion.h1>

                {/* 4. Concise Description */}
                <motion.p
                  variants={{
                    hidden: { opacity: 0, y: 28 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.52, ease: TRIPWE_EASE },
                    },
                  }}
                  className="mt-2.5 max-w-md line-clamp-3 text-xs leading-relaxed text-white/85 sm:mt-4 sm:line-clamp-none sm:text-sm"
                >
                  {activeSlide.description}
                </motion.p>

                {/* 5. Action Buttons Row */}
                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: 28 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.52, ease: TRIPWE_EASE },
                    },
                  }}
                  className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onToggleSave(activeSlide.place.id)}
                    aria-label="Simpan ke Wishlist"
                    title="Simpan ke Wishlist"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-white shadow-lg transition hover:bg-amber-500 active:scale-95 sm:h-11 sm:w-11"
                  >
                    <Bookmark className={`h-4 w-4 sm:h-4.5 sm:w-4.5 ${isBookmarked ? 'fill-white' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeSlide.ctaLabel === 'LEMPAR KE VOTING') {
                        onThrowToVoting(activeSlide.place);
                      } else {
                        onAddToItinerary(activeSlide.place);
                      }
                    }}
                    className="rounded-full border border-white/60 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition-all hover:bg-white hover:text-slate-950 active:scale-[0.98] sm:px-6 sm:py-3 sm:text-xs sm:tracking-[0.15em]"
                  >
                    {activeSlide.ctaLabel}
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewDetail(activeSlide.place)}
                    className="inline-flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-white/85 transition hover:text-white sm:text-xs sm:tracking-[0.12em]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>LIHAT DETAIL</span>
                  </button>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT-BOTTOM: Preview Card Queue + Controls + Giant Number */}
          <div className="flex flex-col lg:w-[54%] lg:pl-6">
            {/* Horizontal Queue of Rounded Vertical Cards (175x250 on desktop, compact on small) */}
            <div className="hidden items-end gap-4 overflow-visible sm:flex">
              {queueSlides.map((slide) => {
                const targetIdx = slides.findIndex((s) => s.id === slide.id);
                const isJustExited = slide.id === safePrevSlide.id && safePrevSlide.id !== activeSlide.id;
                return (
                  <motion.button
                    key={`${tabKey}-q-${slide.id}`}
                    type="button"
                    layout="position"
                    layoutId={isJustExited ? undefined : `cinematic-card-${tabKey}-${slide.id}`}
                    initial={isJustExited ? { opacity: 0, x: 56 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    whileHover={{ y: -8, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 250, damping: 26 }}
                    onClick={() => goToIndex(targetIdx)}
                    className="group relative h-[220px] w-[155px] shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-slate-900 text-left shadow-2xl focus:outline-none focus:ring-2 focus:ring-[#F59E0B] lg:h-[250px] lg:w-[175px]"
                  >
                    <Image
                      src={slide.image}
                      alt={`${slide.line1} ${slide.line2}`}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

                    {slide.badge && (
                      <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FCD34D] backdrop-blur-sm">
                        {slide.badge.split('•')[0].trim()}
                      </span>
                    )}

                    <div className="absolute inset-x-0 bottom-0 p-3.5">
                      <div className="mb-1.5 h-[2px] w-4 bg-white/80" />
                      <span className="block truncate text-[10px] font-medium text-white/80">
                        {slide.subtitle}
                      </span>
                      <span className="mt-0.5 block font-display text-sm font-extrabold uppercase leading-tight text-white">
                        {slide.line1}
                        <br />
                        {slide.line2}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Bottom Controls Row: Mobile Nav Arrows + Interactive 12-Slide Dots Track + Giant Counter */}
            <div className="mt-3 flex items-center sm:mt-5">
              {/* Compact Prev/Next controls on mobile bottom bar instead of overlapping text */}
              <div className="mr-3 flex items-center gap-1.5 md:hidden">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Slide sebelumnya (mobile)"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/35 text-white backdrop-blur-md active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Slide berikutnya (mobile)"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/35 text-white backdrop-blur-md active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Interactive multi-slide jump bar */}
              <div
                className="mr-3 flex flex-1 items-center gap-1 sm:mr-5 sm:gap-1.5"
                role="tablist"
                aria-label="Pilih slide destinasi"
              >
                {slides.map((s, idx) => {
                  const isCurrent = idx === safeIndex;
                  return (
                    <button
                      key={`${tabKey}-dot-${s.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-label={`Slide ${idx + 1}: ${s.place.name}`}
                      title={`${String(idx + 1).padStart(2, '0')} • ${s.place.name}`}
                      onClick={() => goToIndex(idx)}
                      className={`h-[4px] rounded-full transition-all duration-300 ${
                        isCurrent
                          ? 'flex-[2.4] bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.85)]'
                          : 'flex-1 bg-white/30 hover:bg-white/65'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Giant Tabular Slide Number + Total */}
              <div className="flex items-baseline gap-1 overflow-hidden sm:gap-1.5">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${tabKey}-num-${safeIndex}`}
                    initial={{ y: 24, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -24, opacity: 0 }}
                    transition={{ duration: 0.28, ease: TRIPWE_EASE }}
                    className="tabular-nums block font-display text-3xl font-black leading-none text-white sm:text-6xl"
                  >
                    {String(safeIndex + 1).padStart(2, '0')}
                  </motion.span>
                </AnimatePresence>
                <span className="tabular-nums text-xs font-bold text-white/55 sm:text-base">
                  / {String(slides.length).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </LayoutGroup>
    </section>
  );
}
