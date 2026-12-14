'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Heart,
  Sparkles,
  Plus,
  Vote,
  Megaphone,
  UserCheck,
  Check,
} from 'lucide-react';
import SpotlyLogo from '@/components/SpotlyLogo';
import type { DashboardTab } from '@/types/tripwe';

interface NavbarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  savedCount: number;
  onOpenSaved: () => void;
  nickname: string;
  onUpdateNickname: (name: string) => void;
  onPrimaryCta: () => void;
  activeInviteCode: string;
  newSpotsCount: number;
}

const NAV_ITEMS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'liburan', label: 'Liburan' },
  { id: 'restoran', label: 'Restoran' },
  { id: 'cafe', label: 'Cafe Radar' },
  { id: 'monitoring', label: 'Monitoring' },
  { id: 'maia', label: 'TRAI AI' },
  { id: 'tentang', label: 'Tentang Kami' },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  savedCount,
  onOpenSaved,
  nickname,
  onUpdateNickname,
  onPrimaryCta,
  activeInviteCode,
  newSpotsCount,
}: NavbarProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(nickname);

  const ctaConfig =
    activeTab === 'restoran'
      ? { label: 'Buat Voting', icon: Vote }
      : activeTab === 'cafe'
        ? { label: 'Lapor Kafe', icon: Megaphone }
        : { label: 'Buat Trip', icon: Plus };

  const CtaIcon = ctaConfig.icon;
  const initials = nickname
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-[1380px] items-center justify-between gap-2 px-3.5 sm:h-[72px] sm:px-6 lg:px-8">
        {/* Left: spotly Brand Logo */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelectTab('liburan')}
            className="group flex shrink-0 items-center text-left transition-transform hover:scale-[1.02] focus:outline-none"
            aria-label="spotly Beranda"
          >
            <SpotlyLogo variant="light" height={34} className="h-[26px] sm:h-[34px]" />
          </button>
        </div>

        {/* Center: Navigation Tabs */}
        <nav className="hidden shrink-0 items-center gap-0.5 lg:flex" aria-label="Navigasi Utama">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-2 text-[13px] transition-colors xl:px-3 xl:text-sm ${
                  isActive
                    ? 'font-bold text-[#4F46E5]'
                    : 'font-medium text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.id === 'maia' && <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />}
                <span>{item.label}</span>
                {item.id === 'cafe' && newSpotsCount > 0 && (
                  <span className="ml-0.5 hidden shrink-0 rounded-full bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-bold text-[#4F46E5] 2xl:inline-block">
                    {newSpotsCount} Baru
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="tripwe-nav-indicator"
                    className="absolute bottom-[-18px] left-2.5 right-2.5 h-[3px] rounded-full bg-[#4F46E5]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Wishlist Heart, User Avatar, Workspace Shortcut & Primary CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href={`/trip/${activeInviteCode}`}
            className="hidden shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#EEF2FF]/60 px-2.5 py-1.5 text-xs font-semibold text-[#4F46E5] transition hover:bg-[#EEF2FF] xl:inline-flex"
            title="Buka workspace kolaboratif aktif"
          >
            <span className="hidden 2xl:inline">Workspace</span>
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#0F172A] shadow-2xs">
              {activeInviteCode}
            </span>
          </Link>

          <button
            type="button"
            onClick={onOpenSaved}
            className="relative flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-slate-700 transition hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/50 hover:text-[#4F46E5] sm:h-10 sm:w-10"
            aria-label="Wishlist Tersimpan"
            title="Tempat Tersimpan"
          >
            <Heart className={`h-4 w-4 sm:h-4.5 sm:w-4.5 ${savedCount > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
            {savedCount > 0 && (
              <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[9.5px] font-bold text-white ring-2 ring-white sm:h-4.5 sm:min-w-4.5 sm:text-[10px]">
                {savedCount}
              </span>
            )}
          </button>

          {/* User Avatar + Guest Nickname Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setDraftName(nickname);
                setEditingProfile((v) => !v);
              }}
              className="flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white p-0.5 transition hover:border-slate-300 sm:py-1 sm:pl-1 sm:pr-3"
              title="Ubah nama panggilan kolaborasi (Guest Mode)"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#4F46E5] to-indigo-600 text-xs font-bold text-white">
                {initials || 'M'}
              </span>
              <span className="hidden max-w-[96px] truncate text-xs font-semibold text-[#0F172A] sm:block">
                {nickname}
              </span>
            </button>

            {editingProfile && (
              <div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xl">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <UserCheck className="h-4 w-4 text-[#4F46E5]" />
                  <span>Identitas Kolaborasi (Guest)</span>
                </div>
                <p className="mb-3 text-[11px] leading-relaxed text-slate-500">
                  Nama ini dipakai saat kamu upvote, lapor kafe baru, atau gabung trip tanpa daftar.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateNickname(draftName);
                    setEditingProfile(false);
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Nama kamu..."
                    className="w-full rounded-xl border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex shrink-0 items-center justify-center rounded-xl bg-[#0F172A] px-2.5 py-1.5 text-white hover:bg-slate-800"
                    aria-label="Simpan nama"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onPrimaryCta}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-[#0F172A] px-3 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] sm:gap-1.5 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <CtaIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{ctaConfig.label}</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Horizontal Tab Strip */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-[#E2E8F0] bg-white px-3 py-1.5 lg:hidden">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold transition ${
                isActive
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
