'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowUp,
  ArrowRight,
  MapPin,
  Navigation,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';

export const TRIPWE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#4F46E5] via-sky-500 to-emerald-400"
      aria-hidden="true"
    />
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: TRIPWE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 14, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.9 }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          className="fixed bottom-3.5 left-3.5 z-40 inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/95 text-xs font-bold text-[#0F172A] shadow-lg backdrop-blur-md transition hover:border-[#4F46E5]/40 hover:text-[#4F46E5] sm:bottom-6 sm:left-6 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5"
        >
          <ArrowUp className="h-4 w-4 text-[#4F46E5] sm:h-3.5 sm:w-3.5" />
          <span className="hidden sm:inline">Ke Atas</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

const TIMELINE_STEPS = [
  {
    step: '01',
    title: 'Ceritakan Mood ke TRAI AI',
    subtitle: 'Natural Language → Filter Cerdas',
    description:
      'Ketik suasana hati seperti "kafe WFC adem di Jogja di bawah 50rb" dan Gemini Structured Output langsung menyaring lokasi, fasilitas, dan match score.',
    badge: '99% Mood Match',
    icon: Sparkles,
    tint: 'bg-[#EEF2FF] text-[#4F46E5]',
  },
  {
    step: '02',
    title: 'Radar Presisi & Voting Grup',
    subtitle: 'PostGIS 250 m – 15 km + Live Poll',
    description:
      'Urutkan kafe terdekat lengkap dengan cek Wi-Fi, colokan, dan buka 24 jam, atau lempar kandidat restoran ke Voting Makan Malam Grup secara real-time.',
    badge: 'Live Sync',
    icon: Navigation,
    tint: 'bg-sky-50 text-sky-600',
  },
  {
    step: '03',
    title: 'Susun Itinerary Drag & Drop',
    subtitle: 'Wishlist Terurut → Jadwal Harian',
    description:
      'Anggota grup cukup masuk lewat link undangan (Guest Mode), upvote ide favorit, lalu seret kartu langsung ke Day 1, Day 2, atau Day 3 tanpa daftar.',
    badge: 'Multi-Tab Realtime',
    icon: Users,
    tint: 'bg-emerald-50 text-emerald-600',
  },
  {
    step: '04',
    title: 'Peta Rute & Split Budget WA',
    subtitle: 'OpenStreetMap + Ringkasan Patungan',
    description:
      'Setiap perubahan urutan jadwal otomatis menggambar marker bernomor & estimasi jarak tempuh di peta, lalu siap disalin ke WhatsApp dalam 1 klik.',
    badge: '1-Klik Copy to WA',
    icon: Wallet,
    tint: 'bg-amber-50 text-amber-600',
  },
];

export function JourneyScrollTimeline({
  activeInviteCode,
}: {
  activeInviteCode: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 82%', 'end 55%'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
  });
  const lineScaleY = useTransform(smoothProgress, [0, 1], [0.08, 1]);
  const lineScaleX = useTransform(smoothProgress, [0, 1], [0.08, 1]);

  return (
    <section
      ref={containerRef}
      aria-label="Timeline Perjalanan Pintar spotly"
      className="mx-auto mt-16 max-w-[1380px] px-4 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-[28px] border border-[#E2E8F0] bg-gradient-to-br from-white via-[#F8FAFC] to-[#EEF2FF]/70 p-6 shadow-xs sm:p-10">
        {/* Header */}
        <ScrollReveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-1 text-xs font-bold text-[#4F46E5]">
              <MapPin className="h-3.5 w-3.5" />
              Alur Kerja Kolaboratif
            </span>
            <h2 className="mt-2.5 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              Dari Ide Spontan Jadi Rute Nyata dalam{' '}
              <span className="text-[#4F46E5]">4 Langkah</span>
            </h2>
          </div>

          <Link
            href={`/trip/${activeInviteCode}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#4F46E5]"
          >
            <span>Coba Workspace {activeInviteCode}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </ScrollReveal>

        {/* Scroll-Driven Horizontal Progress Line (Desktop) */}
        <div className="relative mt-10 hidden lg:block">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <motion.div
              style={{ scaleX: lineScaleX }}
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#4F46E5] via-sky-500 to-emerald-500"
            />
          </div>
        </div>

        {/* Timeline Grid with Mobile Vertical Scroll Spine */}
        <div className="relative mt-6 lg:mt-6">
          <div className="absolute bottom-4 left-5 top-4 w-1 overflow-hidden rounded-full bg-slate-200/80 lg:hidden">
            <motion.div
              style={{ scaleY: lineScaleY }}
              className="h-full w-full origin-top rounded-full bg-gradient-to-b from-[#4F46E5] via-sky-500 to-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 pl-12 lg:grid-cols-4 lg:pl-0">
            {TIMELINE_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: idx * 0.1, ease: TRIPWE_EASE }}
                  whileHover={{ y: -5 }}
                  className="group relative rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition-shadow hover:border-[#4F46E5]/35 hover:shadow-lg"
                >
                  {/* Timeline Node Dot */}
                  <span className="absolute -left-[39px] top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#4F46E5] text-[9px] font-bold text-white shadow-sm lg:-top-[33px] lg:left-6">
                    {idx + 1}
                  </span>

                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.tint} transition-transform group-hover:scale-105`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-bold text-slate-600 border border-[#E2E8F0]">
                      {item.badge}
                    </span>
                  </div>

                  <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                    Step {item.step} • {item.subtitle}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
