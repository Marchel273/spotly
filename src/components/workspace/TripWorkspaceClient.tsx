'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { DragDropProvider, DragOverlay, useDroppable } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import { move } from '@dnd-kit/helpers';
import {
  ArrowLeft,
  ArrowRight,
  BotMessageSquare,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  GripVertical,
  MessageSquare,
  Plus,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import SpotlyLogo from '@/components/SpotlyLogo';
import Footer from '@/components/Footer';
import { ScrollProgressBar, TRIPWE_EASE } from '@/components/MotionPrimitives';
import { WorkspaceSkeleton } from '@/components/SkeletonLoaders';
import { SEED_PLACES } from '@/data/seedPlaces';
import { formatDateRangeID, formatRupiah } from '@/lib/format';
import { CITY_ANCHORS } from '@/lib/geo';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  addItemComment,
  addPlaceToTripWishlist,
  createOrLoadTripWorkspace,
  getOrCreateGuestIdentity,
  joinTripAsGuest,
  persistTripItems,
  setActiveInviteCode,
  subscribeFallbackBroadcast,
  toggleItemVote,
  updateTripDetails,
} from '@/lib/tripStore';
import type { ItineraryItem, Place, TripWorkspaceData } from '@/types/tripwe';

const RouteMap = dynamic(() => import('@/components/workspace/RouteMap'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
        <div className="skeleton-shimmer h-4 w-40 rounded-lg" />
        <div className="skeleton-shimmer h-6 w-24 rounded-full" />
      </div>
      <div className="skeleton-shimmer h-[320px] w-full sm:h-[360px] lg:h-[420px]" />
      <div className="space-y-2 border-t border-[#E2E8F0] p-3.5">
        <div className="skeleton-shimmer h-8 w-full rounded-xl" />
        <div className="skeleton-shimmer h-8 w-full rounded-xl" />
      </div>
    </div>
  ),
});

interface TripWorkspaceClientProps {
  inviteCode: string;
}

function DroppableZone({
  id,
  children,
  className = '',
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { ref, isDropTarget } = useDroppable({
    id,
    type: 'column',
    accept: ['item'],
  });

  return (
    <div
      ref={ref}
      className={`${className} transition-colors ${
        isDropTarget ? 'ring-2 ring-[#4F46E5] bg-[#EEF2FF]/40' : ''
      }`}
    >
      {children}
    </div>
  );
}

function DroppableDayTab({
  dayId,
  dayNumber,
  count,
  isActive,
  onClick,
}: {
  dayId: string;
  dayNumber: number;
  count: number;
  isActive: boolean;
  onClick: () => void;
}) {
  const { ref, isDropTarget } = useDroppable({
    id: dayId,
    type: 'column',
    accept: ['item'],
  });

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
        isDropTarget
          ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
          : isActive
            ? 'bg-[#0F172A] text-white shadow-xs'
            : 'border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
      }`}
    >
      <span>Day {dayNumber}</span>
      <span
        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
          isActive || isDropTarget ? 'bg-white/20 text-white' : 'bg-[#EEF2FF] text-[#4F46E5]'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function WishlistSortableCard({
  item,
  index,
  currentToken,
  activeDayNumber,
  onUpvote,
  onUpdateNotes,
  onAddComment,
  onQuickSchedule,
  onRemoveItem,
}: {
  item: ItineraryItem;
  index: number;
  currentToken: string;
  activeDayNumber: number;
  onUpvote: (itemId: string) => void;
  onUpdateNotes: (itemId: string, notes: string) => void;
  onAddComment: (itemId: string, body: string) => void;
  onQuickSchedule: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
}) {
  const { ref, handleRef, isDragging } = useSortable({
    id: item.id,
    index,
    group: 'wishlist',
    type: 'item',
    accept: ['item'],
  });

  const [commentText, setCommentText] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(item.notes);
  const hasVoted = item.votes.some((v) => v.voter_token === currentToken);
  const primaryMood = item.place_snapshot.mood_tags[0] || 'Santai';

  return (
    <div
      ref={ref}
      className={`rounded-2xl border bg-white p-3.5 shadow-2xs transition ${
        isDragging ? 'opacity-45 border-[#4F46E5]' : 'border-[#E2E8F0] hover:border-[#4F46E5]/35'
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          ref={handleRef}
          type="button"
          className="mt-1 cursor-grab text-slate-400 hover:text-[#4F46E5] active:cursor-grabbing"
          aria-label="Seret ke Itinerary"
          title="Seret ke kolom Itinerary"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <Image
          src={item.place_snapshot.image_url}
          alt={item.place_snapshot.name}
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-xl object-cover"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
              {item.place_snapshot.category}
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-bold text-[#4F46E5]">
              <BotMessageSquare className="h-2.5 w-2.5" />
              AI: {item.ai_mood_score}% Mood <span className="capitalize">{primaryMood}</span>
            </span>
          </div>

          <h4 className="mt-1 truncate font-display text-sm font-bold text-[#0F172A]">
            {item.place_snapshot.name}
          </h4>
          <p className="tabular-nums text-[11px] font-semibold text-slate-500">
            Est. {formatRupiah(item.estimated_cost)} • {item.place_snapshot.city}
          </p>
        </div>

        {/* Upvote Button */}
        <button
          type="button"
          onClick={() => onUpvote(item.id)}
          className={`flex shrink-0 flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 transition ${
            hasVoted
              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
              : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
          }`}
          title="Upvote pilihan ini"
        >
          <ThumbsUp className={`h-3.5 w-3.5 ${hasVoted ? 'fill-[#4F46E5]' : ''}`} />
          <span className="tabular-nums mt-0.5 text-[11px] font-bold">{item.votes.length}</span>
        </button>
      </div>

      {/* Mini Notes */}
      <div className="mt-2.5 rounded-xl bg-[#F8FAFC] px-3 py-2 text-[11px] text-slate-600">
        {editingNote ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateNotes(item.id, noteDraft);
              setEditingNote(false);
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder='Contoh: "Tutup hari Senin"'
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] focus:border-[#4F46E5] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#0F172A] px-2 py-1 text-[10px] font-semibold text-white"
            >
              Simpan
            </button>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="italic">
              {item.notes ? `“${item.notes}”` : 'Tambah catatan mini (mis. tutup hari Senin)...'}
            </span>
            <button
              type="button"
              onClick={() => {
                setNoteDraft(item.notes);
                setEditingNote(true);
              }}
              className="shrink-0 text-[#4F46E5] hover:underline"
            >
              Edit
            </button>
          </div>
        )}
      </div>

      {/* Comments */}
      {item.comments.length > 0 && (
        <div className="mt-2 space-y-1">
          {item.comments.slice(-2).map((c) => (
            <div key={c.id} className="flex items-start gap-1.5 text-[11px] text-slate-600">
              <MessageSquare className="mt-0.5 h-3 w-3 shrink-0 text-[#4F46E5]" />
              <span>
                <strong className="text-[#0F172A]">{c.author_name}:</strong> {c.body}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Comment Input & Quick Add to Active Day */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!commentText.trim()) return;
            onAddComment(item.id, commentText);
            setCommentText('');
          }}
          className="flex min-w-[160px] flex-1 items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1.5"
        >
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Komentar grup..."
            className="w-full bg-transparent text-[11px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="text-[#4F46E5] hover:text-indigo-700"
            aria-label="Kirim komentar"
          >
            <Send className="h-3 w-3" />
          </button>
        </form>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onQuickSchedule(item.id)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0F172A] px-3 py-1.5 text-[10px] font-semibold text-white hover:bg-slate-800"
            title={`Masukkan ke Day ${activeDayNumber}`}
          >
            <span>Day {activeDayNumber}</span>
            <ArrowRight className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => onRemoveItem(item.id)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            aria-label="Hapus item"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ScheduledSortableCard({
  item,
  index,
  dayId,
  memberCount,
  onUpdateTimeSlot,
  onToggleCostType,
  onUpdateCost,
  onMoveToWishlist,
}: {
  item: ItineraryItem;
  index: number;
  dayId: string;
  memberCount: number;
  onUpdateTimeSlot: (itemId: string, timeSlot: string) => void;
  onToggleCostType: (itemId: string) => void;
  onUpdateCost: (itemId: string, cost: number) => void;
  onMoveToWishlist: (itemId: string) => void;
}) {
  const { ref, handleRef, isDragging } = useSortable({
    id: item.id,
    index,
    group: dayId,
    type: 'item',
    accept: ['item'],
  });

  const perPerson =
    item.cost_type === 'shared'
      ? Math.round(item.estimated_cost / Math.max(1, memberCount))
      : item.estimated_cost;

  return (
    <div
      ref={ref}
      className={`rounded-2xl border bg-white p-3.5 shadow-2xs transition ${
        isDragging ? 'opacity-45 border-[#4F46E5]' : 'border-[#E2E8F0] hover:border-[#4F46E5]/35'
      }`}
    >
      {/* Top Header Row: Grip + Number + Title + Wishlist Pill */}
      <div className="flex items-start gap-2">
        <button
          ref={handleRef}
          type="button"
          className="mt-1 shrink-0 cursor-grab text-slate-400 hover:text-[#4F46E5] active:cursor-grabbing"
          aria-label="Geser urutan aktivitas"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] font-display text-xs font-bold text-white">
          {index + 1}
        </span>

        <div className="min-w-0 flex-1">
          <h4 className="font-display text-sm font-bold leading-snug text-[#0F172A]">
            {item.place_snapshot.name}
          </h4>
          <p className="mt-0.5 text-[11px] capitalize text-slate-500">
            {item.place_snapshot.city} • {item.place_snapshot.category}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onMoveToWishlist(item.id)}
          className="shrink-0 whitespace-nowrap rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
        >
          ← Wishlist
        </button>
      </div>

      {/* Full-Width Symmetrical Time Slot + Cost Type Row */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
          <input
            type="text"
            value={item.time_slot}
            onChange={(e) => onUpdateTimeSlot(item.id, e.target.value)}
            aria-label="Slot Waktu"
            className="tabular-nums w-full min-w-0 bg-transparent text-[11px] font-bold text-[#0F172A] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => onToggleCostType(item.id)}
          className={`flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
            item.cost_type === 'shared'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5]'
          }`}
          title="Klik untuk tukar Individual vs Shared"
        >
          <span className="truncate">
            {item.cost_type === 'shared' ? 'Shared (Patungan)' : 'Individual'}
          </span>
        </button>
      </div>

      {/* Full-Width Cost & Per-Person Bar */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-[11px] font-medium text-slate-500">Rp</span>
          <input
            type="number"
            step={5000}
            min={0}
            value={item.estimated_cost}
            onChange={(e) => onUpdateCost(item.id, Number(e.target.value) || 0)}
            aria-label="Estimasi biaya"
            className="tabular-nums w-20 rounded-lg border border-[#E2E8F0] bg-white px-2 py-0.5 text-right text-xs font-bold text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
          />
        </div>
        <span className="tabular-nums shrink-0 text-xs font-extrabold text-[#4F46E5]">
          {formatRupiah(perPerson)} / org
        </span>
      </div>

      <p className="mt-1.5 truncate text-[11px] text-slate-500">
        {item.notes || 'Siap berangkat bersama'}
      </p>
    </div>
  );
}

export default function TripWorkspaceClient({ inviteCode }: TripWorkspaceClientProps) {
  const [trip, setTrip] = useState<TripWorkspaceData | null>(null);
  const [activeDayId, setActiveDayId] = useState<string>('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [editingDates, setEditingDates] = useState(false);
  const [startDateDraft, setStartDateDraft] = useState('');
  const [endDateDraft, setEndDateDraft] = useState('');

  // Guest Mode & Invite Modal
  const [guestIdentity, setGuestIdentity] = useState({
    token: 'guest-marchelino',
    nickname: 'Marchelino',
  });
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [guestNicknameInput, setGuestNicknameInput] = useState('');

  // Add Place Quick Catalog Modal
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);

  // Drag container tracking & mobile section view switcher
  const [dragContainers, setDragContainers] = useState<Record<string, string[]> | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'all' | 'wishlist' | 'itinerary' | 'map'>('all');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setActiveInviteCode(inviteCode);
    const data = await createOrLoadTripWorkspace(inviteCode);
    setTrip(data);
    setTitleDraft(data.title);
    setStartDateDraft(data.start_date);
    setEndDateDraft(data.end_date);
    setActiveDayId((prev) =>
      prev && data.days.some((d) => d.id === prev) ? prev : data.days[0]?.id ?? ''
    );
  }, [inviteCode]);

  useEffect(() => {
    let active = true;

    async function init() {
      setActiveInviteCode(inviteCode);
      const id = getOrCreateGuestIdentity();
      const data = await createOrLoadTripWorkspace(inviteCode);
      if (!active) return;
      setGuestIdentity(id);
      setGuestNicknameInput(id.nickname);
      setTrip(data);
      setTitleDraft(data.title);
      setStartDateDraft(data.start_date);
      setEndDateDraft(data.end_date);
      setActiveDayId((prev) =>
        prev && data.days.some((d) => d.id === prev) ? prev : data.days[0]?.id ?? ''
      );
    }

    init();

    const unsubBroadcast = subscribeFallbackBroadcast((topic) => {
      if (topic === `trip_updated_${inviteCode.toUpperCase()}`) {
        loadWorkspace();
      }
    });

    return () => {
      active = false;
      unsubBroadcast();
    };
  }, [inviteCode, loadWorkspace]);

  // Supabase Realtime for itinerary_items, item_votes, item_comments, trips, trip_members
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !trip?.id) return;

    const channel = supabase
      .channel(`trip-workspace-${trip.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'itinerary_items', filter: `trip_id=eq.${trip.id}` },
        () => loadWorkspace()
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'item_votes' }, () =>
        loadWorkspace()
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'item_comments' }, () =>
        loadWorkspace()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${trip.id}` },
        () => loadWorkspace()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [trip?.id, loadWorkspace]);

  const baseContainers = useMemo<Record<string, string[]>>(() => {
    if (!trip) return { wishlist: [] };
    const result: Record<string, string[]> = {
      wishlist: trip.items
        .filter((i) => i.status === 'wishlist')
        .sort((a, b) => b.votes.length - a.votes.length || a.position_index - b.position_index)
        .map((i) => i.id),
    };
    for (const day of trip.days) {
      result[day.id] = trip.items
        .filter((i) => i.status === 'scheduled' && i.trip_day_id === day.id)
        .sort((a, b) => a.position_index - b.position_index)
        .map((i) => i.id);
    }
    return result;
  }, [trip]);

  const activeContainers = dragContainers ?? baseContainers;

  const itemMap = useMemo(() => {
    const m = new Map<string, ItineraryItem>();
    for (const it of trip?.items ?? []) {
      m.set(it.id, it);
    }
    return m;
  }, [trip]);

  const wishlistItems = useMemo(
    () =>
      (activeContainers.wishlist ?? [])
        .map((id) => itemMap.get(id))
        .filter((x): x is ItineraryItem => Boolean(x)),
    [activeContainers, itemMap]
  );

  const activeDay = useMemo(
    () => trip?.days.find((d) => d.id === activeDayId) ?? trip?.days[0],
    [trip, activeDayId]
  );

  const scheduledDayItems = useMemo(
    () =>
      (activeContainers[activeDay?.id ?? ''] ?? [])
        .map((id) => itemMap.get(id))
        .filter((x): x is ItineraryItem => Boolean(x)),
    [activeContainers, activeDay, itemMap]
  );

  const memberCount = Math.max(1, trip?.members.length ?? 1);

  const budgetPerPerson = useMemo(() => {
    if (!trip) return 0;
    return trip.items
      .filter((i) => i.status === 'scheduled')
      .reduce((sum, item) => {
        if (item.cost_type === 'shared') {
          return sum + Math.round(item.estimated_cost / memberCount);
        }
        return sum + item.estimated_cost;
      }, 0);
  }, [trip, memberCount]);

  async function commitContainers(containers: Record<string, string[]>) {
    if (!trip) return;
    const nextItems: ItineraryItem[] = trip.items.map((item) => {
      if (containers.wishlist?.includes(item.id)) {
        const idx = containers.wishlist.indexOf(item.id);
        return {
          ...item,
          status: 'wishlist',
          trip_day_id: null,
          position_index: (idx + 1) * 1000,
        };
      }
      for (const day of trip.days) {
        const dayIds = containers[day.id] ?? [];
        const idx = dayIds.indexOf(item.id);
        if (idx !== -1) {
          return {
            ...item,
            status: 'scheduled',
            trip_day_id: day.id,
            position_index: (idx + 1) * 1000,
          };
        }
      }
      return item;
    });

    const updated = await persistTripItems(trip, nextItems);
    setTrip(updated);
  }

  async function handleCopyInvite() {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/trip/${inviteCode}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Link undangan ${inviteCode} disalin! Kirim ke teman grup kamu.`);
    } catch {
      showToast(`Kode invite: ${inviteCode}`);
    }
    setGuestModalOpen(true);
  }

  async function handleCopyToWa() {
    if (!trip) return;
    const lines: string[] = [
      `✈️ *${trip.title}* (${formatDateRangeID(trip.start_date, trip.end_date)})`,
      `👥 Anggota (${memberCount}): ${trip.members.map((m) => m.nickname).join(', ')}`,
      `💰 *Estimasi Biaya:* ${formatRupiah(budgetPerPerson)} / orang`,
      '',
    ];

    for (const day of trip.days) {
      const dayItems = trip.items
        .filter((i) => i.status === 'scheduled' && i.trip_day_id === day.id)
        .sort((a, b) => a.position_index - b.position_index);
      lines.push(`📅 *${day.title}*`);
      if (dayItems.length === 0) {
        lines.push('  • (Belum ada aktivitas terjadwal)');
      } else {
        dayItems.forEach((it, idx) => {
          const perOrg =
            it.cost_type === 'shared'
              ? Math.round(it.estimated_cost / memberCount)
              : it.estimated_cost;
          lines.push(
            `  ${idx + 1}. [${it.time_slot}] *${it.place_snapshot.name}* — ${formatRupiah(
              perOrg
            )}/org (${it.cost_type === 'shared' ? 'Patungan' : 'Pribadi'})`
          );
          if (it.notes) lines.push(`     Catatan: ${it.notes}`);
        });
      }
      lines.push('');
    }

    lines.push(`🔗 Edit bareng di spotly: ${window.location.origin}/trip/${trip.invite_code}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Jadwal & split budget berhasil disalin untuk WhatsApp!');
    } catch {
      showToast('Siap ditempel ke WhatsApp!');
    }
  }

  if (!trip) {
    return <WorkspaceSkeleton />;
  }

  const fallbackCenter = CITY_ANCHORS[trip.destination_city] ?? CITY_ANCHORS.Yogyakarta;
  const activeDraggedItem = activeDragId ? itemMap.get(activeDragId) : null;

  return (
    <div
      data-page-scope="subpage"
      className="min-h-screen bg-[#F8FAFC] pb-0"
    >
      <ScrollProgressBar />
      {/* TOP TRIP CONTROL BAR (non-sticky on mobile so content & map scroll cleanly, sticky on lg+) */}
      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md lg:sticky lg:top-0 lg:z-40">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          {/* Left: Back + Brand + Editable Title & Date Range */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-[#4F46E5]/40 hover:text-[#4F46E5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Jelajah</span>
              </Link>
              <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#4F46E5] sm:hidden">
                Kode: {trip.invite_code}
              </span>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <SpotlyLogo variant="mark" height={32} />
              <div className="min-w-0 flex-1">
                {editingTitle ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const updated = await updateTripDetails(trip, { title: titleDraft });
                      setTrip(updated);
                      setEditingTitle(false);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      autoFocus
                      className="w-full rounded-lg border border-[#4F46E5] px-2.5 py-1 font-display text-sm font-bold text-[#0F172A] focus:outline-none sm:text-base"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#0F172A] p-1.5 text-white"
                      aria-label="Simpan judul"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTitleDraft(trip.title);
                      setEditingTitle(true);
                    }}
                    className="group flex max-w-full items-center gap-1.5 text-left"
                  >
                    <h1 className="truncate font-display text-base font-extrabold text-[#0F172A] sm:text-lg">
                      {trip.title}
                    </h1>
                    <Edit3 className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#4F46E5]" />
                  </button>
                )}

                <div className="relative flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setEditingDates((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium hover:text-[#4F46E5]"
                  >
                    <Calendar className="h-3 w-3 text-[#4F46E5]" />
                    <span>{formatDateRangeID(trip.start_date, trip.end_date)}</span>
                  </button>
                  <span className="hidden rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-bold text-[#4F46E5] sm:inline-block">
                    Kode: {trip.invite_code}
                  </span>

                  {editingDates && (
                    <div className="absolute left-0 top-6 z-50 w-64 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xl">
                      <p className="mb-2 text-xs font-bold text-[#0F172A]">Ubah Tanggal Trip</p>
                      <div className="space-y-2">
                        <input
                          type="date"
                          value={startDateDraft}
                          onChange={(e) => setStartDateDraft(e.target.value)}
                          className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="date"
                          value={endDateDraft}
                          onChange={(e) => setEndDateDraft(e.target.value)}
                          className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await updateTripDetails(trip, {
                              start_date: startDateDraft,
                              end_date: endDateDraft,
                            });
                            setTrip(updated);
                            setActiveDayId(updated.days[0]?.id ?? '');
                            setEditingDates(false);
                          }}
                          className="w-full rounded-full bg-[#0F172A] py-1.5 text-xs font-semibold text-white"
                        >
                          Terapkan Hari
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Symmetrical Mobile Collaborators + Shared Budget & Action Pair */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            {/* Collaborators & Shared Budget Summary */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-[#EEF2FF]/75 px-3 py-2 sm:border-0 sm:bg-transparent sm:p-0">
              <button
                type="button"
                onClick={() => setGuestModalOpen(true)}
                className="flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white py-1 pl-1.5 pr-2.5 transition hover:border-[#4F46E5]/40 sm:bg-[#F8FAFC] sm:pl-2 sm:pr-3"
              >
                <div className="flex -space-x-2">
                  {trip.members.slice(0, 4).map((m) => (
                    <span
                      key={m.id}
                      title={m.nickname}
                      style={{ backgroundColor: m.avatar_color }}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-white sm:h-7 sm:w-7 sm:text-[11px]"
                    >
                      {m.nickname[0]?.toUpperCase()}
                    </span>
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-slate-600 sm:text-xs">
                  {trip.members.length} Aktif
                </span>
              </button>

              <div className="flex items-center gap-2 text-right sm:rounded-2xl sm:border sm:border-indigo-200 sm:bg-[#EEF2FF] sm:px-4 sm:py-1.5 sm:text-left">
                <Wallet className="hidden h-4 w-4 text-[#4F46E5] sm:block" />
                <div>
                  <span className="block text-[9.5px] font-bold uppercase tracking-wider text-[#4F46E5] sm:text-[10px]">
                    Shared Budget
                  </span>
                  <span className="tabular-nums font-display text-xs font-extrabold text-[#0F172A] sm:text-sm">
                    Est. {formatRupiah(budgetPerPerson)} / orang
                  </span>
                </div>
              </div>
            </div>

            {/* Symmetrical 2-Column Action Buttons on Mobile */}
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/60 hover:text-[#4F46E5]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Invite</span>
              </button>

              <button
                type="button"
                onClick={handleCopyToWa}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy to WA</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* SYMMETRICAL 3-COLUMN COLLABORATIVE WORKSPACE */}
      <main className="mx-auto mt-4 max-w-[1440px] px-4 pb-6 sm:mt-6 sm:px-6 lg:px-8">
        {/* Mobile Panel Switcher (jump instantly to Peta Rute, Itinerary, or Wishlist) */}
        <div className="mb-4 grid grid-cols-4 gap-1 rounded-2xl border border-[#E2E8F0] bg-white p-1 shadow-2xs lg:hidden">
          {[
            { id: 'all' as const, label: 'Semua' },
            { id: 'wishlist' as const, label: `Wishlist (${wishlistItems.length})` },
            { id: 'itinerary' as const, label: `Day ${activeDay?.day_number ?? 1} (${scheduledDayItems.length})` },
            { id: 'map' as const, label: 'Peta Rute' },
          ].map((tab) => {
            const active = mobilePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobilePanel(tab.id)}
                className={`rounded-xl px-1.5 py-2 text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#0F172A] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <DragDropProvider
          onDragStart={(event) => {
            const id = event.operation.source?.id;
            setActiveDragId(id ? String(id) : null);
            setDragContainers(baseContainers);
          }}
          onDragOver={(event) => {
            setDragContainers((prev) => move(prev ?? baseContainers, event));
          }}
          onDragEnd={async (event) => {
            const finalContainers = dragContainers
              ? move(dragContainers, event)
              : move(baseContainers, event);
            setActiveDragId(null);
            setDragContainers(null);
            if (!event.canceled) {
              await commitContainers(finalContainers);
            }
          }}
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch lg:gap-6">
            {/* LEFT COLUMN: WISHLIST & VOTING */}
            <section
              className={`${
                mobilePanel === 'all' || mobilePanel === 'wishlist' ? 'flex' : 'hidden lg:flex'
              } flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-xs lg:col-span-4 lg:h-[740px]`}
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A]">
                    Wishlist &amp; Voting ({wishlistItems.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Urut suara terbanyak • Seret ke Day
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogModalOpen(true)}
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#4F46E5] hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Ide Baru</span>
                </button>
              </div>

              <DroppableZone
                id="wishlist"
                className="flex-1 space-y-3 overflow-y-auto p-3.5 max-h-[460px] sm:p-4 lg:max-h-none tripwe-scroll"
              >
                {wishlistItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#E2E8F0] p-8 text-center">
                    <p className="text-xs font-semibold text-slate-600">
                      Wishlist kosong — semua tempat sudah masuk jadwal!
                    </p>
                    <button
                      type="button"
                      onClick={() => setCatalogModalOpen(true)}
                      className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Tempat</span>
                    </button>
                  </div>
                ) : (
                  wishlistItems.map((item, index) => (
                    <WishlistSortableCard
                      key={item.id}
                      item={item}
                      index={index}
                      currentToken={guestIdentity.token}
                      activeDayNumber={activeDay?.day_number ?? 1}
                      onUpvote={async (itemId) => {
                        const updated = await toggleItemVote(trip, itemId);
                        setTrip(updated);
                      }}
                      onUpdateNotes={async (itemId, notes) => {
                        const nextItems = trip.items.map((it) =>
                          it.id === itemId ? { ...it, notes } : it
                        );
                        setTrip(await persistTripItems(trip, nextItems));
                      }}
                      onAddComment={async (itemId, body) => {
                        setTrip(await addItemComment(trip, itemId, body));
                      }}
                      onQuickSchedule={async (itemId) => {
                        if (!activeDay) return;
                        const maxPos = trip.items
                          .filter((i) => i.trip_day_id === activeDay.id)
                          .reduce((m, i) => Math.max(m, i.position_index), 0);
                        const nextItems = trip.items.map((it) =>
                          it.id === itemId
                            ? {
                                ...it,
                                status: 'scheduled' as const,
                                trip_day_id: activeDay.id,
                                position_index: maxPos + 1000,
                              }
                            : it
                        );
                        setTrip(await persistTripItems(trip, nextItems));
                        showToast(`Masuk ke Day ${activeDay.day_number}!`);
                      }}
                      onRemoveItem={async (itemId) => {
                        const nextItems = trip.items.filter((it) => it.id !== itemId);
                        setTrip(await persistTripItems(trip, nextItems));
                      }}
                    />
                  ))
                )}
              </DroppableZone>
            </section>

            {/* CENTER COLUMN: ITINERARY BUILDER */}
            <section
              className={`${
                mobilePanel === 'all' || mobilePanel === 'itinerary' ? 'flex' : 'hidden lg:flex'
              } flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-xs lg:col-span-4 lg:h-[740px]`}
            >
              <div className="border-b border-[#E2E8F0] px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0F172A]">
                      Itinerary Harian
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Seret untuk ubah urutan • Toggle biaya Individual / Shared
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    Realtime
                  </span>
                </div>

                {/* Day Switcher Tabs (also valid drag drop targets!) */}
                <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
                  {trip.days.map((day) => (
                    <DroppableDayTab
                      key={day.id}
                      dayId={day.id}
                      dayNumber={day.day_number}
                      count={(activeContainers[day.id] ?? []).length}
                      isActive={activeDay?.id === day.id}
                      onClick={() => setActiveDayId(day.id)}
                    />
                  ))}
                </div>
              </div>

              {activeDay && (
                <DroppableZone
                  id={activeDay.id}
                  className="flex-1 space-y-3 overflow-y-auto p-3.5 max-h-[520px] sm:p-4 lg:max-h-none tripwe-scroll"
                >
                  <div className="flex items-center justify-between rounded-xl bg-[#EEF2FF]/70 px-3.5 py-2 text-xs">
                    <span className="font-bold text-[#4F46E5]">{activeDay.title}</span>
                    <span className="text-[11px] font-medium text-slate-600">
                      {activeDay.day_date}
                    </span>
                  </div>

                  {scheduledDayItems.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-[#E2E8F0] p-10 text-center">
                      <p className="font-display text-xs font-bold text-[#0F172A]">
                        Day {activeDay.day_number} masih kosong
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Seret kartu dari Wishlist ke sini atau klik tombol &ldquo;Day{' '}
                        {activeDay.day_number}&rdquo;.
                      </p>
                    </div>
                  ) : (
                    <div className="relative pl-4">
                      {/* Animated Vertical Itinerary Timeline Spine */}
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.45, ease: TRIPWE_EASE }}
                        className="absolute bottom-4 left-1 top-3 w-0.5 origin-top rounded-full bg-[#4F46E5]"
                      />
                      <div className="space-y-3">
                        {scheduledDayItems.map((item, idx) => (
                          <motion.div
                            key={item.id}
                            layout="position"
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.35, delay: idx * 0.05, ease: TRIPWE_EASE }}
                            className="relative"
                          >
                            <span className="absolute -left-[15px] top-5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#4F46E5] shadow-2xs" />
                            <ScheduledSortableCard
                              item={item}
                              index={idx}
                              dayId={activeDay.id}
                              memberCount={memberCount}
                              onUpdateTimeSlot={async (itemId, timeSlot) => {
                                const nextItems = trip.items.map((it) =>
                                  it.id === itemId ? { ...it, time_slot: timeSlot } : it
                                );
                                setTrip(await persistTripItems(trip, nextItems));
                              }}
                              onToggleCostType={async (itemId) => {
                                const nextItems = trip.items.map((it) =>
                                  it.id === itemId
                                    ? {
                                        ...it,
                                        cost_type:
                                          it.cost_type === 'shared'
                                            ? ('individual' as const)
                                            : ('shared' as const),
                                      }
                                    : it
                                );
                                setTrip(await persistTripItems(trip, nextItems));
                              }}
                              onUpdateCost={async (itemId, cost) => {
                                const nextItems = trip.items.map((it) =>
                                  it.id === itemId ? { ...it, estimated_cost: cost } : it
                                );
                                setTrip(await persistTripItems(trip, nextItems));
                              }}
                              onMoveToWishlist={async (itemId) => {
                                const nextItems = trip.items.map((it) =>
                                  it.id === itemId
                                    ? { ...it, status: 'wishlist' as const, trip_day_id: null }
                                    : it
                                );
                                setTrip(await persistTripItems(trip, nextItems));
                              }}
                            />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </DroppableZone>
              )}
            </section>

            {/* RIGHT COLUMN: INTERACTIVE ROUTE MAP */}
            <section
              className={`${
                mobilePanel === 'all' || mobilePanel === 'map' ? 'block' : 'hidden lg:block'
              } lg:col-span-4 lg:h-[740px]`}
            >
              <RouteMap
                items={scheduledDayItems}
                dayLabel={activeDay?.title || 'Rute Harian'}
                fallbackCenter={fallbackCenter}
              />
            </section>
          </div>

          <DragOverlay>
            {activeDraggedItem ? (
              <div className="w-[300px] rounded-2xl border-2 border-[#4F46E5] bg-white p-3.5 shadow-2xl">
                <p className="font-display text-sm font-bold text-[#0F172A]">
                  {activeDraggedItem.place_snapshot.name}
                </p>
                <p className="tabular-nums text-xs text-[#4F46E5]">
                  {activeDraggedItem.place_snapshot.city} •{' '}
                  {formatRupiah(activeDraggedItem.estimated_cost)}
                </p>
              </div>
            ) : null}
          </DragOverlay>
        </DragDropProvider>
      </main>

      <Footer activeInviteCode={trip.invite_code} />

      {/* GUEST MODE & INVITE MODAL */}
      {guestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-[#4F46E5]" />
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  Gabung &amp; Undang Kolaborator
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuestModalOpen(false)}
                className="rounded-full border border-[#E2E8F0] p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Mode Tamu aktif: siapa pun yang membuka link undangan cukup memasukkan nama panggilan
              (tersimpan di browser) tanpa wajib registrasi akun.
            </p>

            <div className="mt-4 rounded-2xl bg-[#EEF2FF] p-3 text-xs">
              <span className="font-bold text-[#4F46E5]">Link Undangan:</span>
              <p className="mt-1 break-all font-mono text-[11px] text-[#0F172A]">
                {typeof window !== 'undefined' ? `${window.location.origin}/trip/${inviteCode}` : `/trip/${inviteCode}`}
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!guestNicknameInput.trim()) return;
                const updated = await joinTripAsGuest(trip, guestNicknameInput);
                setTrip(updated);
                setGuestIdentity(getOrCreateGuestIdentity());
                setGuestModalOpen(false);
                showToast(`Bergabung sebagai "${guestNicknameInput}"!`);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Nama Panggilan Kamu di Trip Ini
                </label>
                <input
                  type="text"
                  required
                  value={guestNicknameInput}
                  onChange={(e) => setGuestNicknameInput(e.target.value)}
                  placeholder="cth: Sinta, Dimas, Marchelino..."
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Users className="h-3.5 w-3.5 text-[#4F46E5]" />
                <span>Anggota saat ini: {trip.members.map((m) => m.nickname).join(', ')}</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGuestModalOpen(false)}
                  className="rounded-full border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0F172A] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Simpan Nama &amp; Gabung
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK ADD PLACE FROM CATALOG MODAL */}
      {catalogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl tripwe-scroll">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                Tambah Ide Wisata / Resto / Kafe ke Wishlist
              </h3>
              <button
                type="button"
                onClick={() => setCatalogModalOpen(false)}
                className="rounded-full border border-[#E2E8F0] p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SEED_PLACES.map((place: Place) => {
                const alreadyInTrip = trip.items.some((i) => i.place_snapshot.id === place.id);
                return (
                  <div
                    key={place.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] p-3"
                  >
                    <Image
                      src={place.image_url}
                      alt={place.name}
                      width={56}
                      height={56}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-xs font-bold text-[#0F172A]">
                        {place.name}
                      </p>
                      <p className="tabular-nums text-[11px] text-slate-500">
                        {place.city} • {formatRupiah(place.price_per_person)}
                      </p>
                      <button
                        type="button"
                        disabled={alreadyInTrip}
                        onClick={async () => {
                          const res = await addPlaceToTripWishlist(place, trip.invite_code);
                          setTrip(res.trip);
                          showToast(`"${place.name}" ditambahkan ke Wishlist!`);
                        }}
                        className={`mt-1.5 rounded-full px-3 py-1 text-[10px] font-bold ${
                          alreadyInTrip
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#0F172A] text-white hover:bg-slate-800'
                        }`}
                      >
                        {alreadyInTrip ? 'Sudah di Trip' : '+ Tambah ke Wishlist'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.25, ease: TRIPWE_EASE }}
            className="fixed bottom-4 left-4 right-4 z-50 flex items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 py-3 text-xs font-semibold text-white shadow-2xl sm:bottom-6 sm:left-auto sm:right-6"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
