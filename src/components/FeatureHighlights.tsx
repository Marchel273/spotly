'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  BotMessageSquare,
  Users,
  MapPin,
  Wallet,
  Utensils,
  Vote,
  ShieldCheck,
  Wifi,
  Navigation,
  Clock,
  Coffee,
} from 'lucide-react';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';
import type { DashboardTab } from '@/types/tripwe';

interface FeatureHighlightsProps {
  activeTab: DashboardTab;
}

const FEATURES_BY_TAB: Record<
  'liburan' | 'restoran' | 'cafe',
  Array<{
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    tint: string;
  }>
> = {
  liburan: [
    {
      title: 'Kurasi Mood TRAI',
      description: 'TRAI AI mencocokkan destinasi dengan suasana hati, cuaca, dan gaya liburan grup.',
      icon: BotMessageSquare,
      tint: 'bg-[#EEF2FF] text-[#4F46E5]',
    },
    {
      title: 'Itinerary Kolaboratif',
      description: 'Susun jadwal harian bareng teman lewat drag-and-drop & link invite instan.',
      icon: Users,
      tint: 'bg-sky-50 text-sky-600',
    },
    {
      title: 'Peta Rute Terurut',
      description: 'Visualisasi rute bernomor otomatis dengan estimasi jarak dan waktu tempuh.',
      icon: MapPin,
      tint: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Split Budget Transparan',
      description: 'Bedakan biaya pribadi dan patungan grup lengkap dengan ringkasan siap kirim ke WA.',
      icon: Wallet,
      tint: 'bg-amber-50 text-amber-600',
    },
  ],
  restoran: [
    {
      title: 'Voting Makan Malam',
      description: 'Lempar kandidat resto ke polling grup dengan progres persentase real-time.',
      icon: Vote,
      tint: 'bg-[#EEF2FF] text-[#4F46E5]',
    },
    {
      title: 'Filter Ramah Keluarga',
      description: 'Temukan pendopo bambu, kolam koi, dan area bermain anak dengan cepat.',
      icon: ShieldCheck,
      tint: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Rekomendasi Grup TRAI',
      description: 'TRAI memfilter kapasitas meja besar, ruang privat, hingga preferensi halal.',
      icon: Utensils,
      tint: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Estimasi Patungan Jelas',
      description: 'Hitung otomatis estimasi harga per orang sebelum reservasi makan bareng.',
      icon: Wallet,
      tint: 'bg-sky-50 text-sky-600',
    },
  ],
  cafe: [
    {
      title: 'Radar Jarak Presisi',
      description: 'Urutkan kafe terdekat dari 250 m hingga 15 km berbasis lokasi PostGIS.',
      icon: Navigation,
      tint: 'bg-[#EEF2FF] text-[#4F46E5]',
    },
    {
      title: 'Filter Fasilitas WFC',
      description: 'Tandai kafe dengan Wi-Fi cepat, banyak colokan, dan area indoor-outdoor.',
      icon: Wifi,
      tint: 'bg-sky-50 text-sky-600',
    },
    {
      title: 'Radar Kafe Baru Buka',
      description: 'Update komunitas langsung dari Sabang sampai Merauke setiap ada spot baru.',
      icon: Coffee,
      tint: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Spot Buka 24 Jam',
      description: 'Temukan tempat kerja larut malam atau ngopi subuh dengan jam operasional akurat.',
      icon: Clock,
      tint: 'bg-amber-50 text-amber-600',
    },
  ],
};

export default function FeatureHighlights({ activeTab }: FeatureHighlightsProps) {
  const key = activeTab === 'restoran' ? 'restoran' : activeTab === 'cafe' ? 'cafe' : 'liburan';
  const items = FEATURES_BY_TAB[key];

  return (
    <section aria-label="Keunggulan Fitur" className="mx-auto mt-6 max-w-[1380px] px-4 sm:mt-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={`${key}-${item.title}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: TRIPWE_EASE }}
              whileHover={{ y: -4 }}
              className="group rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs transition-shadow hover:border-[#4F46E5]/30 hover:shadow-md sm:p-5"
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.tint} transition-transform duration-300 group-hover:scale-110 sm:h-11 sm:w-11`}
                >
                  <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
