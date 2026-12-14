'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Vote,
} from 'lucide-react';
import { formatDistance, formatRupiah } from '@/lib/format';
import TraiFormattedReply from '@/components/TraiFormattedReply';
import type {
  DashboardTab,
  MaiaApiResponse,
  Place,
  TraiChatHistoryItem,
  TraiChatMode,
  TraiIntent,
} from '@/types/tripwe';

interface MaiAFloatingWidgetProps {
  activeTab: DashboardTab;
  selectedCity: string;
  onAiSearchResult?: (res: MaiaApiResponse) => void;
  onAddToItinerary: (place: Place) => void;
  onThrowToVoting?: (place: Place) => void;
  variant?: 'floating' | 'hero' | 'expanded';
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  customGreeting?: string;
  customQuickPrompts?: string[];
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendations?: Place[];
  followUpSuggestions?: string[];
  poweredBy?: string;
  intent?: TraiIntent;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
}

type BrowserSpeechRecognitionCtor = new () => BrowserSpeechRecognition;

const CONTEXT_CONFIG: Record<
  'liburan' | 'restoran' | 'cafe',
  { greeting: string; quickPrompts: string[] }
> = {
  liburan: {
    greeting: [
      'Halo! Aku **TRAI**, teman ngobrol liburanmu. Pilih topik cepat:',
      '• **Diskusi tujuan** & tips rute anti-macet',
      '• **Susun itinerary teks** atau hitung budget grup',
      '• **Cari spot pas** sesuai mood (tanpa banjir foto)',
    ].join('\n'),
    quickPrompts: [
      'Halo TRAI, bingung mau healing Bandung atau Puncak',
      'Tips hindari macet jalur Puncak akhir pekan?',
      'Susun itinerary Bandung 2 hari dalam teks aja',
      'Cari wisata alam tenang di Bandung',
    ],
  },
  restoran: {
    greeting: [
      'Hai! Aku **TRAI**, teman ngobrol kulineranmu:',
      '• **Hitung patungan** makan malam bareng rombongan',
      '• **Cek info resto** (menu, suasana, & jam buka)',
      '• **Cari spot makan** keluarga atau view alam',
    ].join('\n'),
    quickPrompts: [
      'Kisaran budget makan malam grup 8 orang di Bandung?',
      'Lebih enak kulineran di Bogor atau Bandung?',
      'Ceritain suasana & menu andalan Omah Kecebong',
      'Cari restoran view alam adem untuk keluarga',
    ],
  },
  cafe: {
    greeting: [
      'Hai! Aku **TRAI**, siap bantu urusan ngopi & WFC:',
      '• **Bandingin area ngopi** tenang vs ramai',
      '• **Cek fasilitas** Wi-Fi, colokan, & indoor AC',
      '• **Cari kafe pas** sesuai jarak & budget',
    ].join('\n'),
    quickPrompts: [
      'Halo TRAI, lagi cari suasana nugas yang tenang',
      'Bandingin area Dago vs Cumbuleuit buat WFC',
      'Tips pilih cafe yang nggak terlalu bising buat meeting',
      'Cari cafe tenang dengan Wi-Fi cepat di Bandung',
    ],
  },
};

export default function MaiAFloatingWidget({
  activeTab,
  selectedCity,
  onAiSearchResult,
  onAddToItinerary,
  onThrowToVoting,
  variant = 'floating',
  isOpen,
  onOpenChange,
  customGreeting,
  customQuickPrompts,
}: MaiAFloatingWidgetProps) {
  const ctxKey: 'liburan' | 'restoran' | 'cafe' =
    activeTab === 'restoran' ? 'restoran' : activeTab === 'cafe' ? 'cafe' : 'liburan';
  const cfg = CONTEXT_CONFIG[ctxKey];
  const greetingText = customGreeting || cfg.greeting;
  const quickPrompts =
    customQuickPrompts && customQuickPrompts.length > 0 ? customQuickPrompts : cfg.quickPrompts;

  const [internalOpen, setInternalOpen] = useState(true);
  const open = isOpen !== undefined ? isOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setInternalOpen(next);
  };

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [chatEpoch, setChatEpoch] = useState(0);
  const [chatMode, setChatMode] = useState<'smart' | 'chat_only'>('smart');
  const [collapsedRecMsgIds, setCollapsedRecMsgIds] = useState<Record<string, boolean>>({});
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, loading]);

  const latestFollowUps = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === 'assistant' && m.followUpSuggestions && m.followUpSuggestions.length > 0) {
        return m.followUpSuggestions;
      }
    }
    return [];
  }, [messages]);

  function handleSpeak(text: string, msgId: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/\*\*/g, '');
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = 'id-ID';
    utterance.rate = 1.02;
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().includes('id'));
    if (idVoice) utterance.voice = idVoice;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  }

  function handleVoiceInput() {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: BrowserSpeechRecognitionCtor;
      webkitSpeechRecognition?: BrowserSpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'id-ID';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setPrompt(transcript);
          void runMaiA(transcript);
        }
      };
      recognition.start();
    } catch {
      setListening(false);
    }
  }

  function handleResetChat() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
    setMessages([]);
    setChatEpoch((e) => e + 1);
    setCollapsedRecMsgIds({});
    setPrompt('');
  }

  async function runMaiA(text: string) {
    const query = text.trim();
    if (!query || loading) return;

    const historyPayload: TraiChatHistoryItem[] = messages.slice(-12).map((m) => ({
      role: m.role,
      content: m.text,
      mentionedPlaceSlugs: m.recommendations?.map((p) => p.slug).slice(0, 6),
    }));

    const epochSnapshot = chatEpoch;
    setMessages((prev) => [
      ...prev,
      {
        id: `e${epochSnapshot}-user-${prev.length + 1}`,
        role: 'user',
        text: query,
      },
    ]);
    setPrompt('');
    setLoading(true);

    try {
      const modeToSend: TraiChatMode = chatMode === 'chat_only' ? 'chat_only' : 'smart';
      const res = await fetch('/api/maia-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          dashboardContext: ctxKey,
          userLocation: { city: selectedCity === 'Semua Kota' ? 'Yogyakarta' : selectedCity },
          history: historyPayload,
          mode: modeToSend,
        }),
      });
      if (!res.ok) throw new Error('Gagal menghubungi TRAI AI');
      const data = (await res.json()) as MaiaApiResponse;

      setMessages((prev) => [
        ...prev,
        {
          id: `e${epochSnapshot}-trai-${prev.length + 1}`,
          role: 'assistant',
          text: data.reply,
          recommendations:
            chatMode === 'chat_only' ? [] : Array.isArray(data.recommendations) ? data.recommendations : [],
          followUpSuggestions: data.followUpSuggestions,
          poweredBy: data.powered_by,
          intent: data.intent,
        },
      ]);
      onAiSearchResult?.(data);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e${epochSnapshot}-err-${prev.length + 1}`,
          role: 'assistant',
          text: 'Maaf, koneksi ke TRAI sempat terputus. Coba kirim pesan lagi ya — saya tetap siap ngobrol!',
          recommendations: [],
          followUpSuggestions: ['Coba ulangi pertanyaan', 'Tips liburan santai Bandung'],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runMaiA(prompt);
  }

  function toggleMessageCards(msgId: string) {
    setCollapsedRecMsgIds((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  }

  if (variant === 'hero' && !open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group ml-auto flex items-center gap-2.5 rounded-full border border-white/70 bg-white/95 px-4 py-2.5 shadow-xl shadow-indigo-950/15 backdrop-blur-md transition-all hover:scale-105 hover:bg-white"
        aria-label="Buka asisten TRAI AI"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-linear-to-br from-[#4F46E5] to-indigo-700 text-white shadow-sm">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span className="text-sm font-bold text-[#0F172A]">TRAI</span>
        <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          Ngobrol
        </span>
      </button>
    );
  }

  const wrapperClass =
    variant === 'expanded'
      ? 'w-full overflow-hidden rounded-3xl border border-indigo-100/90 bg-white/95 shadow-xl shadow-indigo-950/5 backdrop-blur-md'
      : variant === 'hero'
        ? 'ml-auto w-full max-w-[355px] overflow-hidden rounded-2xl border border-white/85 bg-white/95 shadow-2xl shadow-indigo-950/15 backdrop-blur-xl'
        : 'w-full max-w-[365px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl shadow-indigo-950/15 backdrop-blur-md';

  const scrollHeightClass = variant === 'expanded' ? 'max-h-[430px]' : 'max-h-[270px]';

  return (
    <div className={wrapperClass}>
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-3">
        <div className="flex items-center gap-2.5">
          {variant === 'hero' && onOpenChange && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-label="Kecilkan widget TRAI"
              title="Kecilkan TRAI"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-[#4F46E5] to-indigo-700 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight text-[#0F172A]">TRAI</span>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#4F46E5]">
                Asisten & Ngobrol
              </span>
            </div>
            <p className="text-[10.5px] font-medium text-slate-500">
              {chatMode === 'chat_only'
                ? 'Mode Ngobrol Murni (tanpa kartu foto)'
                : 'Mode Smart • Bisa ngobrol atau cari tempat'}
            </p>
          </div>
        </div>

        {/* Mode Toggle & Reset */}
        <div className="flex items-center gap-1.5">
          <div
            className="flex items-center rounded-full border border-slate-200 bg-slate-50 p-0.5 text-[10.5px] font-bold"
            role="group"
            aria-label="Mode obrolan TRAI"
          >
            <button
              type="button"
              onClick={() => setChatMode('smart')}
              className={`rounded-full px-2.5 py-1 transition-all ${
                chatMode === 'smart'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Smart
            </button>
            <button
              type="button"
              onClick={() => setChatMode('chat_only')}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition-all ${
                chatMode === 'chat_only'
                  ? 'bg-[#4F46E5] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Obrolan teks saja tanpa memunculkan kartu foto tempat"
            >
              <MessageCircle className="h-3 w-3" />
              Ngobrol Saja
            </button>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              title="Mulai obrolan baru"
              aria-label="Reset obrolan TRAI"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Chat Thread */}
      <div className={`space-y-3 overflow-y-auto bg-[#F8FAFC]/80 px-4 py-3.5 ${scrollHeightClass}`}>
        {/* Initial Welcome Bubble */}
        <div className="flex items-start gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[#4F46E5]">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="flex-1 rounded-2xl rounded-tl-xs border border-indigo-100 bg-white p-3 shadow-2xs">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#4F46E5]">TRAI</span>
              <button
                type="button"
                onClick={() => handleSpeak(greetingText, 'greeting')}
                className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-indigo-50 hover:text-[#4F46E5]"
                aria-label="Bacakan sapaan TRAI"
              >
                {speakingMsgId === 'greeting' ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#4F46E5]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <TraiFormattedReply text={greetingText} compact />
          </div>
        </div>

        {/* Starter Conversation Chips */}
        {messages.length === 0 && (
          <div className="space-y-1.5 pl-9">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Mulai obrolan cepat:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void runMaiA(chip)}
                  className="rounded-full border border-indigo-200/80 bg-white px-3 py-1.5 text-left text-[11px] font-semibold text-indigo-700 transition-all hover:border-[#4F46E5] hover:bg-[#4F46E5] hover:text-white"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Multi-turn Messages */}
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[84%] rounded-2xl rounded-tr-xs bg-[#0F172A] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-white shadow-xs">
                  {msg.text}
                </div>
              </div>
            );
          }

          const hasRecs =
            chatMode !== 'chat_only' && msg.recommendations && msg.recommendations.length > 0;
          const recsHidden = Boolean(collapsedRecMsgIds[msg.id]);

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[#4F46E5]">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-2 rounded-2xl rounded-tl-xs border border-indigo-100 bg-white p-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#4F46E5]">TRAI</span>
                    {msg.intent && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9.5px] font-semibold text-slate-500">
                        {msg.intent === 'chat'
                          ? 'Obrolan'
                          : msg.intent === 'itinerary_plan'
                            ? 'Rencana Trip'
                            : msg.intent === 'place_detail'
                              ? 'Info Tempat'
                              : 'Rekomendasi'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpeak(msg.text, msg.id)}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-indigo-50 hover:text-[#4F46E5]"
                    aria-label="Bacakan balasan TRAI"
                  >
                    {speakingMsgId === msg.id ? (
                      <VolumeX className="h-3.5 w-3.5 text-[#4F46E5]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <TraiFormattedReply text={msg.text} compact />

                {/* Optional Place Cards ONLY when requested */}
                {hasRecs && msg.recommendations && (
                  <div className="pt-1.5">
                    <button
                      type="button"
                      onClick={() => toggleMessageCards(msg.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-[11px] font-bold text-[#4F46E5] transition-colors hover:bg-indigo-100"
                    >
                      {recsHidden ? (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          Tampilkan {msg.recommendations.length} tempat terkait
                        </>
                      ) : (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          Sembunyikan {msg.recommendations.length} kartu tempat
                        </>
                      )}
                    </button>

                    {!recsHidden && (
                      <div className="mt-2 space-y-2">
                        {msg.recommendations.slice(0, variant === 'expanded' ? 4 : 3).map((place) => (
                          <div
                            key={place.id}
                            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2 transition-all hover:border-indigo-200 hover:bg-white"
                          >
                            <Image
                              src={place.image_url}
                              alt={place.name}
                              width={44}
                              height={44}
                              className="h-11 w-11 shrink-0 rounded-lg object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate text-xs font-bold text-[#0F172A]">
                                  {place.name}
                                </p>
                                <span className="shrink-0 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-bold text-[#4F46E5]">
                                  {place.mood_match_percentage ?? 94}%
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500">
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin className="h-3 w-3 text-[#4F46E5]" />
                                  {place.city}
                                  {place.distance_meters
                                    ? ` • ${formatDistance(place.distance_meters)}`
                                    : ''}
                                </span>
                                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  {place.rating}
                                </span>
                                <span className="tabular-nums font-medium text-slate-700">
                                  {formatRupiah(place.price_per_person)}
                                </span>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onAddToItinerary(place)}
                                className="inline-flex items-center gap-0.5 rounded-full bg-[#0F172A] px-2.5 py-1 text-[10px] font-bold text-white transition-colors hover:bg-[#4F46E5]"
                                title="Tambahkan ke Itinerary"
                              >
                                <Plus className="h-3 w-3" />
                                Trip
                              </button>
                              {onThrowToVoting && (
                                <button
                                  type="button"
                                  onClick={() => onThrowToVoting(place)}
                                  className="inline-flex items-center gap-0.5 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-bold text-[#4F46E5] transition-colors hover:bg-indigo-100"
                                  title="Lempar ke Voting Grup"
                                >
                                  <Vote className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing Indicator */}
        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-xs border border-indigo-100 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-500 shadow-2xs">
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4F46E5] [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4F46E5] [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4F46E5]" />
              </span>
              <span>TRAI sedang mengetik...</span>
            </div>
          </div>
        )}

        {/* Follow-up conversational chips */}
        {!loading && latestFollowUps.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pl-9">
            {latestFollowUps.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void runMaiA(chip)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-[#4F46E5] hover:bg-indigo-50 hover:text-[#4F46E5]"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Input Footer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-100 bg-white px-3.5 py-2.5"
      >
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 transition-all focus-within:border-[#4F46E5] focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              chatMode === 'chat_only'
                ? 'Ngobrol santai sama TRAI di sini...'
                : 'Tanya TRAI atau ajak ngobrol bebas...'
            }
            disabled={loading}
            className="w-full bg-transparent text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
          />
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
              listening
                ? 'bg-rose-500 text-white'
                : 'text-slate-400 hover:bg-slate-200/70 hover:text-[#0F172A]'
            }`}
            aria-label="Input suara"
            title="Bicara dengan TRAI"
          >
            {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-sm transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Kirim pesan ke TRAI"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] font-medium text-slate-400">
          <span>
            Enter untuk kirim • {chatMode === 'chat_only' ? 'Kartu gambar dinonaktifkan' : 'Kartu hanya muncul jika kamu mencari tempat'}
          </span>
          <span>Powered by TRAI AI</span>
        </div>
      </form>
    </div>
  );
}
