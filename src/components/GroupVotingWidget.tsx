'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Vote, CheckCircle2, Users, Utensils } from 'lucide-react';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import type { GroupPoll } from '@/types/tripwe';

interface GroupVotingWidgetProps {
  poll: GroupPoll;
  currentToken: string;
  onToggleVote: (optionId: string) => void;
}

export default function GroupVotingWidget({
  poll,
  currentToken,
  onToggleVote,
}: GroupVotingWidgetProps) {
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voters.length, 0);

  return (
    <section
      id="voting-makan-malam-grup"
      className="mx-auto mt-8 max-w-[1380px] px-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4F46E5]">
              <Vote className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">{poll.title}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live Sync
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Klik <span className="font-semibold text-[#4F46E5]">Lempar ke Voting</span> pada
                kartu restoran di bawah untuk menambah kandidat, lalu vote bareng anggota grup.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-slate-600">
            <Users className="h-4 w-4 text-[#4F46E5]" />
            <span className="tabular-nums">{totalVotes} Total Suara Masuk</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {poll.options.map((opt) => {
            const count = opt.voters.length;
            const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const votedByMe = opt.voters.some((v) => v.voter_token === currentToken);

            return (
              <motion.button
                key={opt.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onToggleVote(opt.id)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-colors ${
                  votedByMe
                    ? 'border-[#4F46E5] bg-[#EEF2FF]/45 shadow-sm'
                    : 'border-[#E2E8F0] bg-white hover:border-[#4F46E5]/40 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {opt.image_url ? (
                      <Image
                        src={opt.image_url}
                        alt={opt.label}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                        <Utensils className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <p className="font-display text-sm font-bold text-[#0F172A]">{opt.label}</p>
                      <p className="tabular-nums text-[11px] text-slate-500">
                        {opt.city || 'Indonesia'}
                        {opt.price_per_person ? ` • ${formatRupiah(opt.price_per_person)}/org` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {votedByMe && <CheckCircle2 className="h-4.5 w-4.5 text-[#4F46E5]" />}
                    <span className="tabular-nums font-display text-sm font-extrabold text-[#4F46E5]">
                      {percentage}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3.5">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, percentage)}%` }}
                      transition={{ duration: 0.55, ease: TRIPWE_EASE }}
                      className={`h-full rounded-full ${
                        votedByMe ? 'bg-[#4F46E5]' : 'bg-indigo-400'
                      }`}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Diusulkan oleh {opt.added_by}</span>
                    <span className="tabular-nums font-semibold text-[#0F172A]">
                      {count} suara
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
