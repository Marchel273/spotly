'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, BotMessageSquare, Compass, Globe, MapPin, ShieldCheck } from 'lucide-react';
import SpotlyLogo from '@/components/SpotlyLogo';
import type { DashboardTab } from '@/types/tripwe';

interface FooterProps {
  activeInviteCode?: string;
  onSelectTab?: (tab: DashboardTab) => void;
}

export default function Footer({
  activeInviteCode = 'JOGJA26',
  onSelectTab,
}: FooterProps) {
  return (
    <footer className="mt-16 border-t border-slate-800 bg-[#0F172A] text-white">
      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <SpotlyLogo variant="mono-white" height={30} />
            <p className="mt-4 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
              Platform kolaboratif wisata, restoran keluarga, dan cafe radar WFC di Indonesia
              bersama asisten ngobrol <strong className="text-white">TRAI AI</strong> dan papan
              itinerary real-time tanpa drama.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href={`/trip/${activeInviteCode}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Buka Workspace {activeInviteCode}</span>
              </Link>

              <a
                href="https://github.com/Marchel273/spotly"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
              >
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                <span>GitHub Repo</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Eksplorasi
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs font-medium text-slate-300">
              {[
                { id: 'liburan' as const, label: 'Destinasi Liburan' },
                { id: 'restoran' as const, label: 'Restoran & Voting' },
                { id: 'cafe' as const, label: 'Cafe Radar WFC' },
                { id: 'monitoring' as const, label: 'Monitoring Tempat' },
                { id: 'maia' as const, label: 'Ngobrol TRAI AI' },
                { id: 'tentang' as const, label: 'Tentang spotly' },
              ].map((item) => (
                <li key={item.id}>
                  {onSelectTab ? (
                    <button
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className="text-left transition hover:text-white"
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link href="/" className="transition hover:text-white">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Core Features */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Fitur Utama
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300">
              <li className="flex items-center gap-1.5">
                <BotMessageSquare className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                <span>Chat Multi-Turn TRAI</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Peta Rute OpenStreetMap</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>Guest Mode Tanpa Ribet</span>
              </li>
              <li>Split Budget Patungan WA</li>
            </ul>
          </div>

          {/* Popular Cities */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Jangkauan Nusantara
            </h3>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {[
                'Bandung',
                'Bogor & Sentul',
                'Puncak',
                'Yogyakarta',
                'Jakarta',
                'Makassar',
                'Medan',
                'Sabang – Merauke',
              ].map((city) => (
                <span
                  key={city}
                  className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                >
                  {city}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800 pt-6 text-[11px] text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 spotly Indonesia. Semua hak dilindungi.</p>
          <p className="font-medium text-slate-300">
            Dibangun untuk perjalanan grup yang lebih rapi &amp; terukur.
          </p>
        </div>
      </div>
    </footer>
  );
}
