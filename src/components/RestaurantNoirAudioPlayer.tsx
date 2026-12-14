'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  ExternalLink,
  Music2,
  Pause,
  Play,
  Radio,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { NoirJazzSynthEngine } from '@/lib/noirJazzSynth';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';

interface YtPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (vol: number) => void;
  loadVideoById: (idOrOpts: string | { videoId: string }) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YtNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YtPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YtPlayerInstance }) => void;
        onError?: (ev: { data: number }) => void;
      };
    }
  ) => YtPlayerInstance;
}

declare global {
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
    webkitAudioContext?: typeof AudioContext;
  }
}

interface NoirTrack {
  id: string;
  videoId: string;
  shortLabel: string;
  title: string;
  artist: string;
  youtubeUrl: string;
}

const NOIR_TRACKS: NoirTrack[] = [
  {
    id: 'one-more-drink-1940',
    videoId: 'KHYfygE9FYc',
    shortLabel: "One More Drink? (1940's Noir)",
    title: "One More Drink? — 1940's Noir Jazz",
    artist: "Tom's Jazz Lounge",
    youtubeUrl: 'https://www.youtube.com/watch?v=KHYfygE9FYc',
  },
  {
    id: 'just-one-more-drink-noir',
    videoId: '7gtIh5dF9Xk',
    shortLabel: 'Just One More Drink (Lounge Mix)',
    title: 'Just One More Drink — Jazz Noir',
    artist: "Tom's Jazz Lounge",
    youtubeUrl: 'https://www.youtube.com/watch?v=7gtIh5dF9Xk',
  },
];

const PREFS_STORAGE_KEY = 'tripwe_resto_noir_bgm_v1';

interface StoredBgmPrefs {
  userPaused: boolean;
  muted: boolean;
  volume: number;
  trackIndex: number;
  preferredEngine: 'youtube' | 'vinyl-synth';
}

const DEFAULT_PREFS: StoredBgmPrefs = {
  userPaused: false,
  muted: false,
  volume: 35,
  trackIndex: 0,
  preferredEngine: 'youtube',
};

function readStoredPrefs(): StoredBgmPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<StoredBgmPrefs>;
    return {
      userPaused: Boolean(parsed.userPaused),
      muted: Boolean(parsed.muted),
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(100, parsed.volume)) : 35,
      trackIndex: parsed.trackIndex === 1 ? 1 : 0,
      preferredEngine: parsed.preferredEngine === 'vinyl-synth' ? 'vinyl-synth' : 'youtube',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface RestaurantNoirAudioPlayerProps {
  isActive: boolean;
}

export default function RestaurantNoirAudioPlayer({ isActive }: RestaurantNoirAudioPlayerProps) {
  const [prefs, setPrefs] = useState<StoredBgmPrefs>(DEFAULT_PREFS);
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [engineMode, setEngineMode] = useState<'youtube' | 'vinyl-synth'>('youtube');
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [aboveBackToTop, setAboveBackToTop] = useState(false);

  const ytMountRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YtPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytFailoverUsedRef = useRef(false);
  const synthRef = useRef<NoirJazzSynthEngine | null>(null);

  const activeRef = useRef(isActive);
  const prefsRef = useRef(prefs);
  const engineRef = useRef(engineMode);

  // Hydrate stored preferences asynchronously after mount to avoid SSR hydration mismatch
  useEffect(() => {
    let mounted = true;
    void Promise.resolve().then(() => {
      if (!mounted) return;
      const saved = readStoredPrefs();
      prefsRef.current = saved;
      engineRef.current = saved.preferredEngine;
      setPrefs(saved);
      setEngineMode(saved.preferredEngine);
      setPrefsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    activeRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    prefsRef.current = prefs;
    if (!prefsHydrated) return;
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota restrictions
    }
  }, [prefs, prefsHydrated]);

  useEffect(() => {
    engineRef.current = engineMode;
  }, [engineMode]);

  // Keep cleanly stacked above BackToTopButton when scrolled past 420px
  useEffect(() => {
    const onScroll = () => setAboveBackToTop(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const ensureSynth = useCallback(() => {
    if (!synthRef.current) {
      synthRef.current = new NoirJazzSynthEngine();
    }
    return synthRef.current;
  }, []);

  const stopAllPlayback = useCallback(() => {
    try {
      if (ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.pauseVideo();
      }
    } catch {
      // ignore player teardown errors
    }
    synthRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const startVinylFallback = useCallback(async () => {
    setEngineMode('vinyl-synth');
    engineRef.current = 'vinyl-synth';
    try {
      if (ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.pauseVideo();
      }
    } catch {
      // ignore
    }
    const synth = ensureSynth();
    const ok = await synth.start(prefsRef.current.volume, prefsRef.current.muted);
    if (ok && activeRef.current && !prefsRef.current.userPaused) {
      setIsPlaying(true);
      setNeedsGesture(false);
    } else if (activeRef.current && !prefsRef.current.userPaused) {
      setIsPlaying(false);
      setNeedsGesture(true);
    }
  }, [ensureSynth]);

  const startPlayback = useCallback(async () => {
    if (!activeRef.current || prefsRef.current.userPaused) return;

    if (engineRef.current === 'vinyl-synth') {
      const ok = await ensureSynth().start(prefsRef.current.volume, prefsRef.current.muted);
      setIsPlaying(ok);
      setNeedsGesture(!ok);
      return;
    }

    const player = ytPlayerRef.current;
    if (player && ytReadyRef.current) {
      try {
        if (prefsRef.current.muted) {
          player.mute();
        } else {
          player.unMute();
          player.setVolume(prefsRef.current.volume);
        }
        player.playVideo();
        window.setTimeout(() => {
          if (!activeRef.current || prefsRef.current.userPaused) return;
          try {
            const st = ytPlayerRef.current?.getPlayerState();
            if (st !== 1 && st !== 3) {
              setNeedsGesture(true);
            }
          } catch {
            // ignore
          }
        }, 900);
      } catch {
        setNeedsGesture(true);
      }
    }
  }, [ensureSynth]);

  // Lazy-load YouTube IFrame API only once Restoran tab becomes active and engine is youtube
  useEffect(() => {
    if (!prefsHydrated || !isActive || engineMode !== 'youtube') return;

    let cancelled = false;
    let loadTimer: number | null = null;

    const initPlayer = () => {
      if (cancelled || ytPlayerRef.current || !ytMountRef.current || !window.YT?.Player) return;
      const track = NOIR_TRACKS[prefsRef.current.trackIndex] ?? NOIR_TRACKS[0];

      try {
        ytPlayerRef.current = new window.YT.Player(ytMountRef.current, {
          height: 200,
          width: 200,
          videoId: track.videoId,
          playerVars: {
            autoplay: prefsRef.current.userPaused ? 0 : 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            loop: 1,
            modestbranding: 1,
            playsinline: 1,
            playlist: track.videoId,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              try {
                if (prefsRef.current.muted) {
                  ev.target.mute();
                } else {
                  ev.target.unMute();
                  ev.target.setVolume(prefsRef.current.volume);
                }
                if (activeRef.current && !prefsRef.current.userPaused) {
                  synthRef.current?.pause();
                  ev.target.playVideo();
                  window.setTimeout(() => {
                    if (cancelled || !activeRef.current || prefsRef.current.userPaused) return;
                    try {
                      const st = ev.target.getPlayerState();
                      if (st !== 1 && st !== 3) {
                        setNeedsGesture(true);
                      }
                    } catch {
                      // ignore
                    }
                  }, 950);
                }
              } catch {
                // ignore
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              if (ev.data === 1) {
                synthRef.current?.pause();
                setIsPlaying(true);
                setNeedsGesture(false);
              } else if (ev.data === 2) {
                setIsPlaying(false);
              } else if (ev.data === 0 && activeRef.current && !prefsRef.current.userPaused) {
                try {
                  ev.target.playVideo();
                } catch {
                  // ignore
                }
              }
            },
            onError: () => {
              if (cancelled) return;
              if (!ytFailoverUsedRef.current && ytPlayerRef.current) {
                ytFailoverUsedRef.current = true;
                const backupIdx = prefsRef.current.trackIndex === 0 ? 1 : 0;
                const backup = NOIR_TRACKS[backupIdx];
                setPrefs((prev) => ({ ...prev, trackIndex: backupIdx }));
                try {
                  ytPlayerRef.current.loadVideoById(backup.videoId);
                  return;
                } catch {
                  // fall through to local synth
                }
              }
              void startVinylFallback();
            },
          },
        });
      } catch {
        void startVinylFallback();
      }
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => {
          if (!cancelled) {
            void startVinylFallback();
          }
        };
        document.head.appendChild(script);
      }

      loadTimer = window.setTimeout(() => {
        if (!cancelled && !ytReadyRef.current && activeRef.current) {
          void startVinylFallback();
        }
      }, 4500);
    }

    return () => {
      cancelled = true;
      if (loadTimer !== null) {
        window.clearTimeout(loadTimer);
      }
    };
  }, [engineMode, isActive, prefsHydrated, startVinylFallback]);

  // React to tab enter/leave smoothly via deferred callback so state changes follow async lifecycle
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isActive) {
        stopAllPlayback();
        return;
      }
      if (prefsHydrated && !prefsRef.current.userPaused) {
        void startPlayback();
      }
    });
    return () => {
      active = false;
    };
  }, [isActive, prefsHydrated, startPlayback, stopAllPlayback]);

  // One-shot click unlock if browser blocked initial unmuted autoplay while on Restoran
  useEffect(() => {
    if (!isActive || !needsGesture || prefs.userPaused || isPlaying) return;
    const unlock = () => {
      if (!activeRef.current || prefsRef.current.userPaused) return;
      void startPlayback();
    };
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, [isActive, isPlaying, needsGesture, prefs.userPaused, startPlayback]);

  useEffect(() => {
    return () => {
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      synthRef.current?.destroy();
    };
  }, []);

  const handleTogglePlay = async () => {
    if (isPlaying) {
      setPrefs((p) => ({ ...p, userPaused: true }));
      stopAllPlayback();
      return;
    }

    const nextPrefs = { ...prefs, userPaused: false };
    prefsRef.current = nextPrefs;
    setPrefs(nextPrefs);
    setNeedsGesture(false);

    if (engineMode === 'vinyl-synth') {
      const ok = await ensureSynth().start(nextPrefs.volume, nextPrefs.muted);
      setIsPlaying(ok);
      return;
    }

    const player = ytPlayerRef.current;
    if (player && ytReadyRef.current) {
      try {
        if (nextPrefs.muted) player.mute();
        else {
          player.unMute();
          player.setVolume(nextPrefs.volume);
        }
        player.playVideo();
        setIsPlaying(true);
      } catch {
        await startVinylFallback();
      }
    } else {
      // Start ambient synth gently right away if YT IFrame is still initializing
      const ok = await ensureSynth().start(nextPrefs.volume, nextPrefs.muted);
      setIsPlaying(ok);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !prefs.muted;
    setPrefs((p) => ({ ...p, muted: nextMuted }));
    if (engineMode === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
      try {
        if (nextMuted) ytPlayerRef.current.mute();
        else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(prefs.volume);
        }
      } catch {
        // ignore
      }
    }
    synthRef.current?.setVolume(prefs.volume, nextMuted);
  };

  const handleVolumeChange = (nextVol: number) => {
    const nextMuted = nextVol === 0 ? true : prefs.muted && nextVol > 0 ? false : prefs.muted;
    setPrefs((p) => ({ ...p, volume: nextVol, muted: nextMuted }));
    if (engineMode === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
      try {
        if (nextMuted) ytPlayerRef.current.mute();
        else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(nextVol);
        }
      } catch {
        // ignore
      }
    }
    synthRef.current?.setVolume(nextVol, nextMuted);
  };

  const handleSwitchTrack = (idx: number) => {
    const chosen = NOIR_TRACKS[idx] ?? NOIR_TRACKS[0];
    setEngineMode('youtube');
    engineRef.current = 'youtube';
    synthRef.current?.pause();
    const nextPrefs: StoredBgmPrefs = {
      ...prefs,
      trackIndex: idx,
      userPaused: false,
      preferredEngine: 'youtube',
    };
    prefsRef.current = nextPrefs;
    setPrefs(nextPrefs);

    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.loadVideoById(chosen.videoId);
        if (!nextPrefs.muted) {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(nextPrefs.volume);
        }
        ytPlayerRef.current.playVideo();
        setIsPlaying(true);
      } catch {
        void startVinylFallback();
      }
    }
  };

  const handleSelectVinylSynth = async () => {
    const nextPrefs: StoredBgmPrefs = {
      ...prefs,
      userPaused: false,
      preferredEngine: 'vinyl-synth',
    };
    prefsRef.current = nextPrefs;
    setPrefs(nextPrefs);
    await startVinylFallback();
  };

  const currentTrack = NOIR_TRACKS[prefs.trackIndex] ?? NOIR_TRACKS[0];

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] opacity-0"
      >
        <div ref={ytMountRef} />
      </div>

      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.28, ease: TRIPWE_EASE }}
            className={`fixed left-3.5 z-40 sm:left-6 ${
              aboveBackToTop ? 'bottom-[62px] sm:bottom-[74px]' : 'bottom-3.5 sm:bottom-6'
            } transition-[bottom] duration-300`}
          >
            <AnimatePresence>
              {expanded && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: TRIPWE_EASE }}
                  className="mb-3 w-[calc(100vw-28px)] max-w-[335px] overflow-hidden rounded-2xl border border-amber-400/30 bg-[#0F172A]/95 p-4 text-white shadow-2xl backdrop-blur-xl sm:w-[340px]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-700 shadow-lg ring-2 ring-amber-400/40">
                        <Disc3
                          className={`h-6 w-6 text-slate-950 ${
                            isPlaying && !prefs.muted ? 'animate-spin' : ''
                          }`}
                          style={{ animationDuration: '4s' }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400">
                          Restoran Lounge Backsound
                        </p>
                        <p className="truncate font-display text-sm font-bold text-white">
                          {engineMode === 'vinyl-synth'
                            ? 'Vinyl Noir 1940s Ambience'
                            : currentTrack.title}
                        </p>
                        <p className="text-[11px] text-slate-300">
                          {engineMode === 'vinyl-synth'
                            ? 'Mode Synth Luring • Rainy Jazz Club'
                            : `${currentTrack.artist} • YouTube Audio`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpanded(false)}
                      aria-label="Perkecil Pemutar Musik"
                      className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2">
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      aria-label={prefs.muted ? 'Bunyikan Backsound' : 'Bisukan Backsound'}
                      className="text-amber-400 hover:text-amber-300"
                    >
                      {prefs.muted || prefs.volume === 0 ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={prefs.muted ? 0 : prefs.volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      aria-label="Volume Backsound Restoran"
                      className="h-1.5 flex-1 cursor-pointer accent-[#F59E0B]"
                    />
                    <span className="tabular-nums w-8 text-right text-[11px] font-semibold text-slate-300">
                      {prefs.muted ? 0 : prefs.volume}%
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Pilih Trek Tom&apos;s Jazz Lounge
                    </p>
                    {NOIR_TRACKS.map((trk, idx) => {
                      const active = engineMode === 'youtube' && prefs.trackIndex === idx;
                      return (
                        <button
                          key={trk.id}
                          type="button"
                          onClick={() => handleSwitchTrack(idx)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                            active
                              ? 'border border-amber-400/40 bg-amber-500/15 font-bold text-amber-200'
                              : 'bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Music2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <span className="truncate">{trk.shortLabel}</span>
                          </span>
                          {active && (
                            <span className="ml-2 shrink-0 text-[10px] font-bold text-amber-400">
                              Aktif
                            </span>
                          )}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleSelectVinylSynth}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                        engineMode === 'vinyl-synth'
                          ? 'border border-amber-400/40 bg-amber-500/15 font-bold text-amber-200'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Radio className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span className="truncate">Mode Vinyl Noir Synth (Luring)</span>
                      </span>
                      {engineMode === 'vinyl-synth' && (
                        <span className="ml-2 shrink-0 text-[10px] font-bold text-amber-400">
                          Aktif
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                    <span>Otomatis jeda saat pindah tab</span>
                    <a
                      href={currentTrack.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-amber-400 hover:text-amber-300"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex max-w-[330px] items-center gap-2.5 rounded-full border border-amber-400/35 bg-[#0F172A]/95 py-1.5 pl-2 pr-2.5 text-white shadow-2xl backdrop-blur-xl sm:max-w-[380px]">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Jeda Backsound Restoran' : 'Putar Backsound Restoran'}
                title={isPlaying ? 'Jeda Backsound' : 'Putar One More Drink? 1940s Noir Jazz'}
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-md transition hover:scale-105 active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-slate-950" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-slate-950" />
                )}
                {isPlaying && !prefs.muted && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-amber-400/30" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-amber-400">
                      {needsGesture && !isPlaying ? 'Klik Putar 🎷' : '1940 Noir Jazz'}
                    </span>
                    {isPlaying && !prefs.muted && (
                      <span className="inline-flex h-2.5 items-end gap-[2px]" aria-hidden="true">
                        <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-amber-400" />
                        <span
                          className="h-2.5 w-[2px] animate-pulse rounded-full bg-amber-300"
                          style={{ animationDelay: '150ms' }}
                        />
                        <span
                          className="h-2 w-[2px] animate-pulse rounded-full bg-amber-400"
                          style={{ animationDelay: '300ms' }}
                        />
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs font-semibold text-white">
                    One More Drink? • {currentTrack.artist}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={prefs.muted ? 'Bunyikan Audio' : 'Bisukan Audio'}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-amber-300"
              >
                {prefs.muted || prefs.volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={expanded ? 'Tutup Pengaturan Musik' : 'Buka Pengaturan Musik'}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                {expanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
