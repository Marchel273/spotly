'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Wifi,
  PlugZap,
  Trees,
  Clock,
  Sparkles,
  Navigation,
  LocateFixed,
  Plus,
  Vote,
  Radio,
  Compass,
  Users,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Megaphone,
  Baby,
  Utensils,
  Search,
  Wallet,
  X,
  Activity,
  ChevronLeft,
  ChevronRight,
  Gem,
  TrendingUp,
  Hotel,
  Star,
  Mountain,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import CinematicExpandingHero from '@/components/CinematicExpandingHero';
import FeatureHighlights from '@/components/FeatureHighlights';
import PlaceCard from '@/components/PlaceCard';
import CreateReportModal from '@/components/CreateReportModal';
import GroupVotingWidget from '@/components/GroupVotingWidget';
import MaiAFloatingWidget from '@/components/MaiAFloatingWidget';
import TraiFormattedReply from '@/components/TraiFormattedReply';
import MonitoringDashboard from '@/components/MonitoringDashboard';
import RestaurantNoirAudioPlayer from '@/components/RestaurantNoirAudioPlayer';
import {
  BackToTopButton,
  JourneyScrollTimeline,
  ScrollProgressBar,
  ScrollReveal,
  TRIPWE_EASE,
} from '@/components/MotionPrimitives';
import { PlaceGridSkeleton } from '@/components/SkeletonLoaders';
import {
  CreateTripModal,
  PlaceDetailModal,
  SavedWishlistDrawer,
} from '@/components/TripModals';
import { SEED_PLACES } from '@/data/seedPlaces';
import { CITY_ANCHORS } from '@/lib/geo';
import { formatDistance, formatRupiah } from '@/lib/format';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  addPlaceToGroupPoll,
  addPlaceToTripWishlist,
  createOrLoadTripWorkspace,
  fetchGroupPoll,
  fetchPlaces,
  getActiveInviteCode,
  getOrCreateGuestIdentity,
  loadSavedPlaceIds,
  reportNewPlace,
  setActiveInviteCode,
  setGuestNickname,
  subscribeFallbackBroadcast,
  togglePollVote,
  toggleSavedPlaceId,
} from '@/lib/tripStore';
import type {
  DashboardTab,
  GroupPoll,
  MaiaApiResponse,
  Place,
  PlaceCategory,
  PopularityTier,
} from '@/types/tripwe';

export default function TripWeDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DashboardTab>('liburan');
  const [places, setPlaces] = useState<Place[]>(SEED_PLACES);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [addedToTripIds, setAddedToTripIds] = useState<string[]>([]);
  const [nickname, setNickname] = useState('Marchelino');
  const [guestToken, setGuestToken] = useState('guest-marchelino');
  const [activeInviteCode, setActiveCodeState] = useState('JOGJA26');

  // Search & Filters
  const [selectedCity, setSelectedCity] = useState('Semua Kota');
  const [selectedMood, setSelectedMood] = useState('');
  const [holidayType, setHolidayType] = useState<'all' | 'hotel' | 'rekreasi' | 'healing'>('all');
  const [maxBudget, setMaxBudget] = useState('');
  const [maxDistanceMeters, setMaxDistanceMeters] = useState(25000000);
  const [popularityFilter, setPopularityFilter] = useState<PopularityTier | 'all'>('all');
  const [paginationState, setPaginationState] = useState<{ key: string; page: number }>({
    key: '',
    page: 1,
  });
  const ITEMS_PER_PAGE = 18;

  // Cafe Radar anchor & WFC filters
  const [radarCityAnchor, setRadarCityAnchor] = useState<string>('Bandung');
  const [customGpsCoords, setCustomGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [cafeRatingBand, setCafeRatingBand] = useState<'all' | '5' | '4' | '3'>('all');
  const [wfcFilters, setWfcFilters] = useState({
    wifi: false,
    power_outlets: false,
    outdoor: false,
    open_24h: false,
    scenic_view: false,
    best_taste: false,
  });

  // Resto filters & Live Group Poll
  const [restoFilters, setRestoFilters] = useState({
    kids_area: false,
    group_table: false,
    outdoor: false,
    koi_pond: false,
    scenic_view: false,
    best_taste: false,
  });
  const [restoRatingBand, setRestoRatingBand] = useState<'all' | '5' | '4' | '3'>('all');
  const [groupPoll, setGroupPoll] = useState<GroupPoll | null>(null);

  // TRAI AI Results banner, loading skeletons, modal & sticky nav scroll state
  const [aiResult, setAiResult] = useState<MaiaApiResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [traiModalOpen, setTraiModalOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  // Modals & Notifications
  const [detailPlace, setDetailPlace] = useState<Place | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [createTripOpen, setCreateTripOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [liveRadarAlert, setLiveRadarAlert] = useState<Place | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const refreshPlaces = useCallback(async () => {
    const anchor = customGpsCoords ?? CITY_ANCHORS[radarCityAnchor] ?? CITY_ANCHORS.Yogyakarta;
    const loaded = await fetchPlaces({
      category: 'all',
      userLat: anchor.lat,
      userLng: anchor.lng,
      maxDistanceMeters: 25000000,
    });
    setPlaces(loaded);
  }, [customGpsCoords, radarCityAnchor]);

  const refreshPoll = useCallback(async () => {
    const p = await fetchGroupPoll();
    setGroupPoll(p);
  }, []);

  useEffect(() => {
    let active = true;
    const anchor = customGpsCoords ?? CITY_ANCHORS[radarCityAnchor] ?? CITY_ANCHORS.Yogyakarta;

    async function bootstrap() {
      try {
        const identity = getOrCreateGuestIdentity();
        const code = getActiveInviteCode();
        const saved = loadSavedPlaceIds();
        const [loaded, poll, trip] = await Promise.all([
          fetchPlaces({
            category: 'all',
            userLat: anchor.lat,
            userLng: anchor.lng,
            maxDistanceMeters: 25000000,
          }),
          fetchGroupPoll(),
          createOrLoadTripWorkspace(code),
        ]);
        if (!active) return;
        setNickname(identity.nickname);
        setGuestToken(identity.token);
        setActiveCodeState(code);
        setSavedIds(saved);
        setPlaces(loaded);
        setGroupPoll(poll);
        setAddedToTripIds(trip.items.map((i) => i.place_snapshot.id));
      } finally {
        if (active) setPlacesLoading(false);
      }
    }

    bootstrap();

    // Cross-tab BroadcastChannel fallback sync
    const unsubBroadcast = subscribeFallbackBroadcast((topic, payload) => {
      if (topic === 'places_updated') {
        refreshPlaces();
        if (payload && typeof payload === 'object' && 'name' in payload) {
          setLiveRadarAlert(payload as Place);
        }
      }
      if (topic === 'poll_updated') {
        refreshPoll();
      }
      if (topic === 'saved_updated') {
        setSavedIds(loadSavedPlaceIds());
      }
    });

    // Supabase Realtime subscriptions for places (newly opened) and poll_votes
    const supabase = getSupabaseBrowserClient();
    let rtChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (supabase) {
      rtChannel = supabase
        .channel('tripwe-discovery-realtime')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'places', filter: 'is_newly_opened=eq.true' },
          (payload) => {
            refreshPlaces();
            const inserted = payload.new as Place;
            if (inserted?.name) {
              setLiveRadarAlert(inserted);
              showToast(`Radar Baru: ${inserted.name} (${inserted.city}) baru saja dilaporkan!`);
            }
          }
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, () => {
          refreshPoll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_options' }, () => {
          refreshPoll();
        })
        .subscribe();
    }

    return () => {
      active = false;
      unsubBroadcast();
      if (supabase && rtChannel) {
        supabase.removeChannel(rtChannel);
      }
    };
  }, [customGpsCoords, radarCityAnchor, refreshPlaces, refreshPoll, showToast]);

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 560);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function handleUpdateNickname(name: string) {
    const updated = setGuestNickname(name);
    setNickname(updated.nickname);
    setGuestToken(updated.token);
    showToast(`Identitas kolaborasi diubah menjadi "${updated.nickname}"`);
  }

  function handleToggleSave(placeId: string) {
    const next = toggleSavedPlaceId(placeId);
    setSavedIds(next);
    const added = next.includes(placeId);
    showToast(added ? 'Disimpan ke Wishlist pribadi.' : 'Dihapus dari Wishlist.');
  }

  async function handleAddToItinerary(place: Place) {
    const res = await addPlaceToTripWishlist(place, activeInviteCode);
    setAddedToTripIds(res.trip.items.map((i) => i.place_snapshot.id));
    showToast(`"${place.name}" ditambahkan ke Wishlist Trip ${res.inviteCode}!`);
  }

  async function handleThrowToVoting(place: Place) {
    const updated = await addPlaceToGroupPoll(place, nickname);
    setGroupPoll(updated);
    showToast(`"${place.name}" masuk ke Voting Makan Malam Grup!`);
    const el = document.getElementById('voting-makan-malam-grup');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function handleTogglePollVote(optionId: string) {
    const updated = await togglePollVote(optionId);
    setGroupPoll(updated);
  }

  async function handleAskMaiaFromBar() {
    const combinedPrompt = [
      selectedCity !== 'Semua Kota' ? `di ${selectedCity}` : '',
      selectedMood ? `suasana ${selectedMood}` : 'yang nyaman',
      maxBudget ? `budget maksimal ${Number(maxBudget).toLocaleString('id-ID')} rupiah` : '',
    ]
      .filter(Boolean)
      .join(' ');

    setAiLoading(true);
    try {
      const res = await fetch('/api/maia-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt:
            combinedPrompt ||
            `Rekomendasikan ${activeTab === 'cafe' ? 'kafe WFC' : activeTab === 'restoran' ? 'restoran keluarga' : 'destinasi liburan'} terbaik`,
          dashboardContext: activeTab === 'liburan' ? 'liburan' : activeTab,
          userLocation: { city: selectedCity === 'Semua Kota' ? radarCityAnchor : selectedCity },
          mode: 'recommend',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as MaiaApiResponse;
        setAiResult(data);
        const el = document.getElementById('maia-recommendations-strip');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } finally {
      setAiLoading(false);
    }
  }

  function handlePrimaryCta() {
    if (activeTab === 'restoran') {
      const el = document.getElementById('voting-makan-malam-grup');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Pilih restoran lalu klik "Lempar ke Voting" untuk menambah kandidat!');
      return;
    }
    if (activeTab === 'cafe') {
      setReportModalOpen(true);
      return;
    }
    setCreateTripOpen(true);
  }

  function handleUseGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser tidak mendukung geolokasi.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Lokasi GPS aktif! Jarak kafe diperbarui secara presisi.');
      },
      () => {
        showToast('Izin lokasi ditolak, menggunakan pusat kota Yogyakarta.');
      }
    );
  }

  const activeCategory: PlaceCategory =
    activeTab === 'restoran' ? 'restoran' : activeTab === 'cafe' ? 'cafe' : 'wisata';

  const categoryBasePlaces = useMemo(() => {
    return places
      .filter((p) => p.category === activeCategory)
      .filter((p) =>
        selectedCity === 'Semua Kota' ? true : p.city.toLowerCase() === selectedCity.toLowerCase()
      )
      .filter((p) => {
        if (!selectedMood.trim()) return true;
        const q = selectedMood.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.mood_tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .filter((p) => {
        if (activeCategory !== 'wisata' || holidayType === 'all') return true;
        const bag = `${p.name} ${p.description} ${p.mood_tags.join(' ')} ${(p.best_for || []).join(' ')}`.toLowerCase();
        if (holidayType === 'hotel') {
          return bag.includes('hotel') || bag.includes('resort') || bag.includes('glamping') || bag.includes('staycation');
        }
        if (holidayType === 'rekreasi') {
          return bag.includes('rekreasi') || bag.includes('keluarga') || bag.includes('waterpark') || bag.includes('safari') || bag.includes('wahana') || bag.includes('taman') || bag.includes('farmhouse');
        }
        return bag.includes('healing') || bag.includes('alam') || bag.includes('pinus') || bag.includes('curug') || bag.includes('danau') || bag.includes('kawah') || bag.includes('tebing') || bag.includes('teh');
      })
      .filter((p) => {
        if (!maxBudget) return true;
        return p.price_per_person <= Number(maxBudget);
      })
      .filter((p) => {
        if (activeCategory !== 'cafe') return true;
        if (maxDistanceMeters < 25000000 && (p.distance_meters ?? 9999999) > maxDistanceMeters) {
          return false;
        }
        if (wfcFilters.wifi && !p.facilities.wifi) return false;
        if (wfcFilters.power_outlets && !p.facilities.power_outlets) return false;
        if (wfcFilters.outdoor && !p.facilities.outdoor) return false;
        if (wfcFilters.open_24h && !p.facilities.open_24h) return false;
        if (wfcFilters.scenic_view) {
          const bag = `${p.name} ${p.description} ${p.mood_tags.join(' ')} ${(p.best_for || []).join(' ')}`.toLowerCase();
          if (
            !p.facilities.scenic_view &&
            !bag.includes('view') &&
            !bag.includes('healing') &&
            !bag.includes('pinus') &&
            !bag.includes('sawah') &&
            !bag.includes('danau') &&
            !bag.includes('sungai') &&
            !bag.includes('gunung') &&
            !bag.includes('kebun teh') &&
            !bag.includes('rooftop')
          ) {
            return false;
          }
        }
        if (wfcFilters.best_taste) {
          const bag = `${p.name} ${p.description} ${p.mood_tags.join(' ')} ${(p.best_for || []).join(' ')}`.toLowerCase();
          if (
            !bag.includes('terenak') &&
            !bag.includes('spesialti') &&
            !bag.includes('specialty') &&
            !bag.includes('roastery') &&
            !bag.includes('roaster') &&
            !bag.includes('artisan') &&
            !bag.includes('manual brew') &&
            !bag.includes('pionir')
          ) {
            return false;
          }
        }
        if (cafeRatingBand === '5' && p.rating < 4.7) return false;
        if (cafeRatingBand === '4' && (p.rating < 4.2 || p.rating >= 4.7)) return false;
        if (cafeRatingBand === '3' && p.rating >= 4.2) return false;
        return true;
      })
      .filter((p) => {
        if (activeCategory !== 'restoran') return true;
        if (restoFilters.kids_area && !p.facilities.kids_area) return false;
        if (restoFilters.group_table && !p.facilities.group_table) return false;
        if (restoFilters.outdoor && !p.facilities.outdoor) return false;
        if (restoFilters.koi_pond && !p.facilities.koi_pond) return false;
        if (restoFilters.scenic_view) {
          const bag = `${p.name} ${p.description} ${p.mood_tags.join(' ')} ${(p.best_for || []).join(' ')}`.toLowerCase();
          if (
            !p.facilities.scenic_view &&
            !bag.includes('view') &&
            !bag.includes('healing') &&
            !bag.includes('sawah') &&
            !bag.includes('danau') &&
            !bag.includes('pinus') &&
            !bag.includes('lembah') &&
            !bag.includes('gunung') &&
            !bag.includes('city')
          ) {
            return false;
          }
        }
        if (restoFilters.best_taste) {
          const bag = `${p.name} ${p.description} ${p.mood_tags.join(' ')} ${(p.best_for || []).join(' ')}`.toLowerCase();
          if (
            !bag.includes('terenak') &&
            !bag.includes('legendaris') &&
            !bag.includes('autentik') &&
            !bag.includes('terbaik') &&
            !bag.includes('favorit') &&
            !bag.includes('sambal') &&
            !bag.includes('sunda')
          ) {
            return false;
          }
        }
        if (restoRatingBand === '5' && p.rating < 4.7) return false;
        if (restoRatingBand === '4' && (p.rating < 4.2 || p.rating >= 4.7)) return false;
        if (restoRatingBand === '3' && p.rating >= 4.2) return false;
        return true;
      });
  }, [
    places,
    activeCategory,
    selectedCity,
    selectedMood,
    holidayType,
    maxBudget,
    maxDistanceMeters,
    wfcFilters,
    cafeRatingBand,
    restoFilters,
    restoRatingBand,
  ]);

  const tierCounts = useMemo(() => {
    const counts = { all: categoryBasePlaces.length, populer: 0, menengah: 0, kurang_populer: 0 };
    for (const p of categoryBasePlaces) {
      const tier = p.popularity_tier ?? 'menengah';
      counts[tier] += 1;
    }
    return counts;
  }, [categoryBasePlaces]);

  const filteredPlaces = useMemo(() => {
    return categoryBasePlaces
      .filter((p) =>
        popularityFilter === 'all' ? true : (p.popularity_tier ?? 'menengah') === popularityFilter
      )
      .sort((a, b) => {
        if (activeCategory === 'cafe') {
          if (selectedCity === 'Semua Kota' && !customGpsCoords) {
            const aBpb =
              ['Bandung', 'Puncak', 'Bogor'].includes(a.city) &&
              (a.why_visit?.length ?? 0) > 0 &&
              (a.gallery_images?.length ?? 1) >= 4
                ? 1
                : 0;
            const bBpb =
              ['Bandung', 'Puncak', 'Bogor'].includes(b.city) &&
              (b.why_visit?.length ?? 0) > 0 &&
              (b.gallery_images?.length ?? 1) >= 4
                ? 1
                : 0;
            if (bBpb !== aBpb) return bBpb - aBpb;
          }
          return (a.distance_meters ?? 0) - (b.distance_meters ?? 0);
        }
        if (activeCategory === 'wisata' || activeCategory === 'restoran') {
          const aCurated = (a.why_visit?.length ?? 0) > 0 && (a.gallery_images?.length ?? 1) >= 4 ? 1 : 0;
          const bCurated = (b.why_visit?.length ?? 0) > 0 && (b.gallery_images?.length ?? 1) >= 4 ? 1 : 0;
          if (bCurated !== aCurated) return bCurated - aCurated;
        }
        return b.rating - a.rating || b.review_count - a.review_count;
      });
  }, [categoryBasePlaces, popularityFilter, activeCategory, selectedCity, customGpsCoords]);

  const totalPages = Math.max(1, Math.ceil(filteredPlaces.length / ITEMS_PER_PAGE));
  const filterKey = JSON.stringify([
    activeTab,
    popularityFilter,
    selectedCity,
    selectedMood,
    holidayType,
    maxBudget,
    maxDistanceMeters,
    wfcFilters,
    cafeRatingBand,
    restoFilters,
    restoRatingBand,
  ]);
  const currentPage = Math.min(
    paginationState.key === filterKey ? paginationState.page : 1,
    totalPages
  );

  const goToPage = useCallback(
    (nextPage: number) => {
      const clamped = Math.max(1, Math.min(totalPages, nextPage));
      setPaginationState({ key: filterKey, page: clamped });
    },
    [filterKey, totalPages]
  );

  const paginatedPlaces = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPlaces.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPlaces, currentPage]);

  const availableCities = useMemo(() => {
    const freq = new Map<string, number>();
    for (const p of places) {
      if (p.category === activeCategory && p.city) {
        freq.set(p.city, (freq.get(p.city) ?? 0) + 1);
      }
    }
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 18)
      .map(([city, count]) => ({ city, count }));
  }, [places, activeCategory]);

  const newlyOpenedPlaces = useMemo(
    () =>
      places
        .filter((p) => p.is_newly_opened)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [places]
  );

  const savedPlaces = useMemo(
    () => places.filter((p) => savedIds.includes(p.id)),
    [places, savedIds]
  );

  const resolveCatalogPlace = useCallback(
    (place: Place): Place =>
      places.find(
        (p) => p.id === place.id || p.slug === place.slug || p.image_url === place.image_url
      ) ?? place,
    [places]
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 sm:pb-20">
      <ScrollProgressBar />
      {/* Sticky light Navbar appears when scrolled past hero or on dedicated TRAI/Monitoring/Tentang tabs */}
      <AnimatePresence>
        {(scrolledPastHero ||
          activeTab === 'maia' ||
          activeTab === 'tentang' ||
          activeTab === 'monitoring') && (
          <motion.div
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0 }}
            transition={{ duration: 0.25, ease: TRIPWE_EASE }}
            className="fixed left-0 right-0 top-0 z-40"
          >
            <Navbar
              activeTab={activeTab}
              onSelectTab={(tab) => {
                if (tab === 'maia') {
                  setTraiModalOpen(true);
                } else {
                  setActiveTab(tab);
                  setAiResult(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              savedCount={savedIds.length}
              onOpenSaved={() => setSavedDrawerOpen(true)}
              nickname={nickname}
              onUpdateNickname={handleUpdateNickname}
              onPrimaryCta={handlePrimaryCta}
              activeInviteCode={activeInviteCode}
              newSpotsCount={newlyOpenedPlaces.length}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
      {/* MAI AI DEDICATED TAB */}
      {activeTab === 'maia' ? (
        <motion.main
          key="tab-maia"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: TRIPWE_EASE }}
          className="mx-auto mt-20 max-w-[1380px] px-4 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-[#E2E8F0] bg-gradient-to-br from-[#EEF2FF] to-white p-6 shadow-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#4F46E5] shadow-2xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  Powered by Google Gemini Structured Output
                </span>
                <h1 className="mt-3 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                  TRAI AI <span className="text-[#4F46E5]">Mood &amp; Need Matcher</span>
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Tulis kebutuhanmu dengan bahasa santai sehari-hari—misalnya &ldquo;kafe adem di
                  Jogja yang Wi-Fi kencang dan banyak colokan buat 3 orang&rdquo; atau &ldquo;resto
                  kolam koi ramah anak di bawah 100rb&rdquo;.
                </p>
                <div className="mt-5">
                  <MaiAFloatingWidget
                    variant="expanded"
                    activeTab="liburan"
                    selectedCity={selectedCity}
                    onAiSearchResult={(res) => {
                      if (res.recommendations && res.recommendations.length > 0) {
                        setAiResult(res);
                      }
                    }}
                    onAddToItinerary={handleAddToItinerary}
                    onThrowToVoting={handleThrowToVoting}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    {aiResult ? 'Hasil Pencocokan TRAI AI' : 'Pilihan Teratas Menurut Mood Traveler'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {aiResult
                      ? `Filter terdeteksi: ${aiResult.filters.category} • ${
                          aiResult.filters.city || 'Seluruh Indonesia'
                        } • ${aiResult.filters.mood_tags.map((t) => `#${t}`).join(' ') || 'Terbaik'}`
                      : 'Coba ketik pertanyaan di panel kiri untuk menyaring rekomendasi secara cerdas.'}
                  </p>
                </div>
                {aiResult && (
                  <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5]">
                    {aiResult.powered_by}
                  </span>
                )}
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {(aiResult?.recommendations.length ? aiResult.recommendations : places.slice(0, 6)).map(
                  (place, idx) => (
                    <PlaceCard
                      key={place.id}
                      index={idx}
                      place={place}
                      activeTab={place.category === 'restoran' ? 'restoran' : place.category === 'cafe' ? 'cafe' : 'liburan'}
                      isSaved={savedIds.includes(place.id)}
                      onToggleSave={handleToggleSave}
                      onViewDetail={setDetailPlace}
                      onAddToItinerary={handleAddToItinerary}
                      onThrowToVoting={place.category === 'restoran' ? handleThrowToVoting : undefined}
                      isAddedToTrip={addedToTripIds.includes(place.id)}
                    />
                  )
                )}
              </div>
            </div>
          </div>
        </motion.main>
      ) : activeTab === 'monitoring' ? (
        <motion.main
          key="tab-monitoring"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: TRIPWE_EASE }}
          className="pt-20"
        >
          <MonitoringDashboard
            onViewDetail={setDetailPlace}
            onAddToItinerary={handleAddToItinerary}
            onOpenReportModal={() => setReportModalOpen(true)}
            onNotify={showToast}
          />
        </motion.main>
      ) : activeTab === 'tentang' ? (
        /* TENTANG KAMI TAB */
        <motion.main
          key="tab-tentang"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: TRIPWE_EASE }}
          className="mx-auto mt-20 max-w-5xl px-4 sm:px-6 lg:px-8"
        >
          <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-sm">
            <div className="bg-gradient-to-r from-[#EEF2FF] via-indigo-50 to-white p-8 sm:p-12">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#4F46E5] shadow-2xs">
                <Compass className="h-3.5 w-3.5" />
                Tentang spotly Indonesia
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
                Satu Workspace Kolaboratif untuk Semua Rencana Jalan Bareng di{' '}
                <span className="text-[#4F46E5]">Indonesia</span>.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                spotly menggabungkan kecerdasan mood TRAI AI, radar lokasi presisi berbasis PostGIS
                dari Sabang sampai Merauke, serta papan itinerary drag-and-drop real-time agar
                grup kamu tidak lagi terjebak chat grup yang berantakan.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/trip/${activeInviteCode}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <span>Buka Workspace {activeInviteCode}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('liburan')}
                  className="rounded-full border border-[#E2E8F0] bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
                >
                  Jelajahi Destinasi
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 p-8 sm:grid-cols-3">
              {[
                {
                  icon: Sparkles,
                  title: 'TRAI AI Mood Matcher',
                  body: 'Ekstraksi niat perjalanan berbahasa Indonesia ke filter lokasi, fasilitas WFC, dan estimasi budget.',
                },
                {
                  icon: Users,
                  title: 'Tanpa Ribet Daftar',
                  body: 'Guest Mode memungkinkan teman langsung ikut voting restoran & menyusun itinerary lewat link undangan.',
                },
                {
                  icon: Radio,
                  title: 'Radar Komunitas Live',
                  body: 'Kafe WFC dan restoran baru buka dari Yogyakarta, Bandung, Jakarta, Makassar, hingga Merauke.',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="rounded-2xl border border-[#E2E8F0] p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#0F172A]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{card.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
          <JourneyScrollTimeline activeInviteCode={activeInviteCode} />
        </motion.main>
      ) : (
        /* MAIN 3 DISCOVERY DASHBOARDS: LIBURAN, RESTORAN, CAFE RADAR */
        <motion.main
          key={`tab-${activeTab}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: TRIPWE_EASE }}
        >
          <CinematicExpandingHero
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              setAiResult(null);
            }}
            onOpenTraiModal={() => setTraiModalOpen(true)}
            onFocusSearchBar={() => {
              const bar = document.getElementById('tripwe-capsule-search');
              bar?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setTimeout(() => {
                document.getElementById('capsule-mood-input')?.focus();
              }, 350);
            }}
            onOpenSaved={() => setSavedDrawerOpen(true)}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onAddToItinerary={(place) => handleAddToItinerary(resolveCatalogPlace(place))}
            onThrowToVoting={(place) => handleThrowToVoting(resolveCatalogPlace(place))}
            onViewDetail={(place) => setDetailPlace(resolveCatalogPlace(place))}
            onPrimaryCta={handlePrimaryCta}
            nickname={nickname}
            onUpdateNickname={handleUpdateNickname}
            activeInviteCode={activeInviteCode}
            isModalOpen={traiModalOpen || Boolean(detailPlace) || reportModalOpen || createTripOpen}
          />

          {/* CAPSULE SEARCH BAR RIGHT BELOW HERO (Lokasi/Jarak • Mood • Budget • Tanya TRAI) */}
          <section
            id="tripwe-capsule-search"
            className="relative z-30 mx-auto mt-5 max-w-5xl px-4 sm:mt-7 sm:px-6"
          >
            <div className="flex flex-col items-stretch divide-y divide-slate-100 rounded-3xl border border-[#E2E8F0] bg-white p-2.5 shadow-xl lg:flex-row lg:items-center lg:gap-2 lg:divide-y-0 lg:rounded-full lg:p-2">
              <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
                {activeTab === 'cafe' ? (
                  <Navigation className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
                ) : (
                  <MapPin className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {activeTab === 'cafe' ? 'Jarak Radar' : 'Lokasi'}
                  </span>
                  {activeTab === 'cafe' ? (
                    <select
                      value={maxDistanceMeters}
                      onChange={(e) => setMaxDistanceMeters(Number(e.target.value))}
                      aria-label="Pilih Jarak"
                      className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                    >
                      <option value={25000000}>Terdekat 0 – 5 km+</option>
                      <option value={5000}>Radius ≤ 5 km</option>
                      <option value={2000}>Radius ≤ 2 km</option>
                      <option value={500}>Radius ≤ 500 m</option>
                      <option value={15000}>Radius ≤ 15 km</option>
                    </select>
                  ) : (
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      aria-label="Pilih Lokasi"
                      className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                    >
                      <option value="Semua Kota">Seluruh Indonesia ({places.filter((p) => p.category === activeCategory).length})</option>
                      {availableCities.map((c) => (
                        <option key={c.city} value={c.city}>
                          {c.city} ({c.count})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="hidden h-8 w-px bg-[#E2E8F0] lg:block" />

              <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
                <Sparkles className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Mood
                  </span>
                  <input
                    id="capsule-mood-input"
                    type="text"
                    value={selectedMood}
                    onChange={(e) => setSelectedMood(e.target.value)}
                    placeholder={
                      activeTab === 'cafe'
                        ? 'Tenang & WFC'
                        : activeTab === 'restoran'
                          ? 'Keluarga & Adem'
                          : 'Santai & Alam'
                    }
                    className="w-full bg-transparent text-xs font-bold text-[#0F172A] placeholder:font-semibold placeholder:text-slate-500 focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="hidden h-8 w-px bg-[#E2E8F0] lg:block" />

              <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
                <Wallet className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Budget
                  </span>
                  <select
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    aria-label="Pilih Budget"
                    className="tabular-nums w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                  >
                    <option value="">
                      {activeTab === 'cafe'
                        ? 'Rp 20rb – Rp 50rb'
                        : activeTab === 'restoran'
                          ? 'Rp 35rb – Rp 100rb'
                          : 'Rp 500rb – Rp 1jt'}
                    </option>
                    <option value="50000">≤ Rp 50.000 / orang</option>
                    <option value="100000">≤ Rp 100.000 / orang</option>
                    <option value="200000">≤ Rp 200.000 / orang</option>
                    <option value="1000000">≤ Rp 1.000.000 / orang</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2.5 lg:pt-0">
                <button
                  type="button"
                  onClick={handleAskMaiaFromBar}
                  className="inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#4F46E5]/30 bg-[#EEF2FF] px-3.5 py-2.5 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-100 sm:px-4 sm:py-3 lg:flex-none"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Tanya TRAI</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('places-discovery-grid');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="inline-flex flex-[1.35] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#4F46E5] active:scale-[0.98] sm:px-6 sm:py-3 sm:text-sm lg:flex-none"
                >
                  <Search className="h-4 w-4" />
                  <span>
                    {activeTab === 'cafe'
                      ? 'Cari Kafe'
                      : activeTab === 'restoran'
                        ? 'Cari Restoran'
                        : 'Cari Destinasi'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          <FeatureHighlights activeTab={activeTab} />

          {/* TRAI AI Skeleton / Results Strip (when triggered from Hero Pill Search Bar or Floating Chat) */}
          {aiLoading ? (
            <section className="mx-auto mt-8 max-w-[1380px] px-4 sm:px-6 lg:px-8">
              <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-[#EEF2FF] via-white to-[#F8FAFC] p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4F46E5] text-white">
                    <Sparkles className="h-5 w-5 animate-spin" />
                  </span>
                  <div className="space-y-1.5">
                    <div className="skeleton-shimmer h-5 w-64 rounded-lg" />
                    <div className="skeleton-shimmer h-3.5 w-80 rounded-full" />
                  </div>
                </div>
                <PlaceGridSkeleton count={3} />
              </div>
            </section>
          ) : (
            aiResult &&
            aiResult.recommendations.length > 0 && (
              <ScrollReveal>
                <section
                  id="maia-recommendations-strip"
                  className="mx-auto mt-8 max-w-[1380px] px-4 sm:px-6 lg:px-8"
                >
              <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-[#EEF2FF] via-white to-[#F8FAFC] p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4F46E5] text-white shadow-sm">
                      <Sparkles className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        Rekomendasi TRAI AI untuk Mood Kamu
                      </h2>
                      <p className="text-xs font-medium text-slate-500">
                        Ringkasan cepat &amp; pilihan tempat paling cocok buat kamu
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiResult(null)}
                    className="rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Tutup Panel AI
                  </button>
                </div>

                <div className="mt-4 rounded-2xl border border-indigo-100/80 bg-white/85 p-4 shadow-2xs">
                  <TraiFormattedReply text={aiResult.reply} />
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {aiResult.recommendations.slice(0, 3).map((rec) => (
                    <div
                      key={rec.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs"
                    >
                      <div className="flex items-start gap-3">
                        <Image
                          src={rec.image_url}
                          alt={rec.name}
                          width={64}
                          height={64}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[10px] font-bold text-[#4F46E5]">
                            <Sparkles className="h-3 w-3" />
                            AI: {rec.mood_match_percentage || 96}% Sesuai Mood
                          </span>
                          <h3 className="mt-1 truncate font-display text-sm font-bold text-[#0F172A]">
                            {rec.name}
                          </h3>
                          <p className="tabular-nums text-xs text-slate-500">
                            {rec.city} • {formatRupiah(rec.price_per_person)} / orang
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex gap-2 border-t border-[#E2E8F0] pt-3">
                        <button
                          type="button"
                          onClick={() => handleAddToItinerary(rec)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Itinerary</span>
                        </button>
                        {rec.category === 'restoran' && (
                          <button
                            type="button"
                            onClick={() => handleThrowToVoting(rec)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#4F46E5] hover:bg-indigo-100"
                          >
                            <Vote className="h-3.5 w-3.5" />
                            <span>Lempar ke Voting</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
              </ScrollReveal>
            )
          )}

          {/* LIVE GROUP POLL ON RESTORAN DASHBOARD */}
          {activeTab === 'restoran' && groupPoll && (
            <GroupVotingWidget
              poll={groupPoll}
              currentToken={guestToken}
              onToggleVote={handleTogglePollVote}
            />
          )}

          {/* CAFE RADAR CONTROLS + LIVE NEWLY OPENED RADAR */}
          {activeTab === 'cafe' && (
            <section className="mx-auto mt-8 max-w-[1380px] space-y-5 px-4 sm:px-6 lg:px-8">
              {/* Cafe City Focus, Rating Band, Radar Anchor & WFC Filter Bar */}
              <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                      <MapPin className="h-3.5 w-3.5 text-[#4F46E5]" />
                      <span>Fokus Cafe:</span>
                    </span>
                    {['Semua Kota', 'Bandung', 'Puncak', 'Bogor', 'Yogyakarta', 'Jakarta'].map(
                      (cityName) => {
                        const active = selectedCity === cityName;
                        return (
                          <button
                            key={cityName}
                            type="button"
                            onClick={() => {
                              setSelectedCity(cityName);
                              if (
                                cityName !== 'Semua Kota' &&
                                (customGpsCoords !== null || radarCityAnchor !== cityName)
                              ) {
                                setPlacesLoading(true);
                                setCustomGpsCoords(null);
                                setRadarCityAnchor(cityName);
                              }
                            }}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                              active
                                ? 'bg-[#0F172A] text-white'
                                : 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {cityName}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>Bintang:</span>
                    </span>
                    {[
                      { key: 'all' as const, label: 'Semua' },
                      { key: '5' as const, label: '★5 (4.7+)' },
                      { key: '4' as const, label: '★4 (4.2–4.6)' },
                      { key: '3' as const, label: '★3–4 Klasik (<4.2)' },
                    ].map((band) => {
                      const active = cafeRatingBand === band.key;
                      return (
                        <button
                          key={band.key}
                          type="button"
                          onClick={() => setCafeRatingBand(band.key)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-amber-500 bg-amber-50 text-amber-800'
                              : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {band.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-3 lg:flex-row lg:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <Navigation className="h-4 w-4 text-[#4F46E5]" />
                      <span>Titik Radar:</span>
                    </span>
                    {['Bandung', 'Puncak', 'Bogor', 'Yogyakarta', 'Jakarta'].map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          if (!customGpsCoords && radarCityAnchor === city) return;
                          setPlacesLoading(true);
                          setCustomGpsCoords(null);
                          setRadarCityAnchor(city);
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          !customGpsCoords && radarCityAnchor === city
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleUseGps}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        customGpsCoords
                          ? 'bg-[#4F46E5] text-white'
                          : 'border border-[#4F46E5]/30 bg-[#EEF2FF] text-[#4F46E5] hover:bg-indigo-100'
                      }`}
                    >
                      <LocateFixed className="h-3.5 w-3.5" />
                      <span>GPS Saya</span>
                    </button>
                  </div>

                  {/* Cafe Healing / WFC Filter Chips */}
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { key: 'scenic_view' as const, label: 'Healing & View Bagus', icon: Mountain },
                      { key: 'best_taste' as const, label: 'Terenak & Spesialti', icon: Sparkles },
                      { key: 'wifi' as const, label: 'Wi-Fi Cepat', icon: Wifi },
                      { key: 'power_outlets' as const, label: 'Banyak Colokan', icon: PlugZap },
                      { key: 'outdoor' as const, label: 'Area Outdoor', icon: Trees },
                      { key: 'open_24h' as const, label: 'Buka 24 Jam', icon: Clock },
                    ].map((chip) => {
                      const Icon = chip.icon;
                      const active = wfcFilters[chip.key];
                      return (
                        <button
                          key={chip.key}
                          type="button"
                          onClick={() =>
                            setWfcFilters((prev) => ({ ...prev, [chip.key]: !prev[chip.key] }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                              : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live Newly Opened Radar (Sabang - Merauke) */}
              <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 via-white to-[#EEF2FF]/60 p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <Radio className="h-4.5 w-4.5 animate-pulse" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-sm font-bold text-[#0F172A] sm:text-base">
                          Radar Kafe &amp; Resto Baru (Sabang – Merauke)
                        </h2>
                        {liveRadarAlert && (
                          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                            Baru Masuk: {liveRadarAlert.name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        Feed real-time laporan komunitas untuk kafe dan resto yang baru buka di seluruh Nusantara.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>Lapor Kafe / Resto Baru</span>
                  </button>
                </div>

                <div className="mt-4 flex gap-3 overflow-x-auto pb-1 tripwe-scroll">
                  {newlyOpenedPlaces.map((spot) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setDetailPlace(spot)}
                      className="flex min-w-[260px] shrink-0 items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3 text-left transition hover:border-[#4F46E5]/40 hover:shadow-sm"
                    >
                      <Image
                        src={spot.image_url}
                        alt={spot.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Baru Buka • {spot.city}
                        </span>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#0F172A]">
                          {spot.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {spot.distance_meters !== undefined
                            ? formatDistance(spot.distance_meters)
                            : spot.province}{' '}
                          • {spot.reported_by ? `oleh ${spot.reported_by}` : 'Terkurasi'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* LIBURAN WILAYAH FOKUS (BANDUNG, PUNCAK, BOGOR) & TIPE LIBURAN CHIPS */}
          {activeTab === 'liburan' && (
            <section className="mx-auto mt-6 max-w-[1380px] space-y-3 px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                    <MapPin className="h-3.5 w-3.5 text-[#4F46E5]" />
                    <span>Fokus Liburan:</span>
                  </span>
                  {['Semua Kota', 'Bandung', 'Puncak', 'Bogor', 'Yogyakarta', 'Malang'].map((cityName) => {
                    const active = selectedCity === cityName;
                    return (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => setSelectedCity(cityName)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {cityName}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#0F172A]">Tipe:</span>
                  {[
                    { key: 'all' as const, label: 'Semua Tipe', icon: Compass },
                    { key: 'hotel' as const, label: 'Hotel & Resort', icon: Hotel },
                    { key: 'rekreasi' as const, label: 'Rekreasi Keluarga', icon: Users },
                    { key: 'healing' as const, label: 'Healing & Alam', icon: Trees },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = holidayType === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setHolidayType(item.key)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                            : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* RESTORAN QUICK FACILITY & CITY CHIPS */}
          {activeTab === 'restoran' && (
            <section className="mx-auto mt-6 max-w-[1380px] space-y-3 px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                    <MapPin className="h-3.5 w-3.5 text-[#4F46E5]" />
                    <span>Fokus Restoran:</span>
                  </span>
                  {['Semua Kota', 'Bandung', 'Puncak', 'Bogor', 'Jakarta', 'Yogyakarta'].map((cityName) => {
                    const active = selectedCity === cityName;
                    return (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => setSelectedCity(cityName)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {cityName}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>Bintang:</span>
                  </span>
                  {[
                    { key: 'all' as const, label: 'Semua' },
                    { key: '5' as const, label: '★5 (4.7+)' },
                    { key: '4' as const, label: '★4 (4.2–4.6)' },
                    { key: '3' as const, label: '★3–4 Klasik (<4.2)' },
                  ].map((band) => {
                    const active = restoRatingBand === band.key;
                    return (
                      <button
                        key={band.key}
                        type="button"
                        onClick={() => setRestoRatingBand(band.key)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-amber-500 bg-amber-50 text-amber-800'
                            : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {band.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">Keunggulan:</span>
                    {[
                      { key: 'scenic_view' as const, label: 'Healing & View Bagus', icon: Mountain },
                      { key: 'best_taste' as const, label: 'Terenak & Legendaris', icon: Sparkles },
                      { key: 'kids_area' as const, label: 'Ramah Anak', icon: Baby },
                      { key: 'group_table' as const, label: 'Meja Grup Besar', icon: Users },
                      { key: 'outdoor' as const, label: 'Taman / Outdoor', icon: Trees },
                      { key: 'koi_pond' as const, label: 'Kolam Koi', icon: Utensils },
                    ].map((chip) => {
                      const Icon = chip.icon;
                      const active = restoFilters[chip.key];
                      return (
                        <button
                          key={chip.key}
                          type="button"
                          onClick={() =>
                            setRestoFilters((prev) => ({ ...prev, [chip.key]: !prev[chip.key] }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                              : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4F46E5] hover:underline"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>Lapor Resto Baru Buka</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 3-COLUMN FEATURED PLACE CARDS GRID */}
          <section
            id="places-discovery-grid"
            className="mx-auto mt-10 max-w-[1380px] px-4 sm:px-6 lg:px-8"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                  {activeTab === 'cafe'
                    ? `Diurutkan Terdekat dari ${customGpsCoords ? 'Lokasi GPS' : radarCityAnchor}`
                    : activeTab === 'restoran'
                      ? 'Kurasi Kuliner Nusantara'
                      : 'Destinasi Terpilih Indonesia'}
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                    {activeTab === 'cafe'
                      ? 'Rekomendasi Cafe Radar & WFC'
                      : activeTab === 'restoran'
                        ? 'Restoran Pilihan Keluarga & Grup'
                        : 'Destinasi Liburan Indonesia'}
                  </h2>
                  <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5] tabular-nums">
                    {filteredPlaces.length} Tempat Terpantau
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(selectedCity !== 'Semua Kota' ||
                  selectedMood ||
                  holidayType !== 'all' ||
                  restoRatingBand !== 'all' ||
                  cafeRatingBand !== 'all' ||
                  maxBudget ||
                  popularityFilter !== 'all' ||
                  maxDistanceMeters < 25000000 ||
                  Object.values(restoFilters).some(Boolean) ||
                  Object.values(wfcFilters).some(Boolean)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCity('Semua Kota');
                      setSelectedMood('');
                      setHolidayType('all');
                      setRestoRatingBand('all');
                      setCafeRatingBand('all');
                      setMaxBudget('');
                      setPopularityFilter('all');
                      setMaxDistanceMeters(25000000);
                      setWfcFilters({
                        wifi: false,
                        power_outlets: false,
                        outdoor: false,
                        open_24h: false,
                        scenic_view: false,
                        best_taste: false,
                      });
                      setRestoFilters({
                        kids_area: false,
                        group_table: false,
                        outdoor: false,
                        koi_pond: false,
                        scenic_view: false,
                        best_taste: false,
                      });
                    }}
                    className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Reset Filter
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('monitoring');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:border-[#4F46E5] hover:text-[#4F46E5]"
                >
                  <Activity className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Monitoring Lengkap</span>
                </button>
                <Link
                  href={`/trip/${activeInviteCode}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-4 py-2 text-xs font-bold text-[#4F46E5] hover:bg-indigo-100"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Lihat Workspace ({addedToTripIds.length} tempat)</span>
                </Link>
              </div>
            </div>

            {/* Popularity Tier Filter Bar (Populer -> Favorit Lokal -> Kurang Populer / Hidden Gem) */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'Semua Popularitas', icon: null, count: tierCounts.all },
                  { id: 'populer', label: 'Populer', icon: TrendingUp, count: tierCounts.populer },
                  { id: 'menengah', label: 'Favorit Lokal', icon: Sparkles, count: tierCounts.menengah },
                  {
                    id: 'kurang_populer',
                    label: 'Kurang Populer / Hidden Gem',
                    icon: Gem,
                    count: tierCounts.kurang_populer,
                  },
                ] as const
              ).map((tier) => {
                const Icon = tier.icon;
                const active = popularityFilter === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setPopularityFilter(tier.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white shadow-xs'
                        : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-[#4F46E5]/40 hover:text-[#0F172A]'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          active
                            ? 'text-amber-400'
                            : tier.id === 'kurang_populer'
                              ? 'text-teal-600'
                              : 'text-[#4F46E5]'
                        }`}
                      />
                    )}
                    <span>{tier.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tier.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {placesLoading ? (
              <PlaceGridSkeleton count={6} />
            ) : filteredPlaces.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-dashed border-[#E2E8F0] bg-white p-12 text-center">
                <p className="font-display text-base font-bold text-[#0F172A]">
                  Belum ada tempat yang cocok dengan kombinasi filter ini.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Coba perluas jarak radius, pilih &ldquo;Seluruh Indonesia&rdquo;, atau tanya TRAI AI untuk
                  alternatif terdekat.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {paginatedPlaces.map((place, idx) => (
                    <PlaceCard
                      key={place.id}
                      index={idx}
                      place={place}
                      activeTab={activeTab}
                      isSaved={savedIds.includes(place.id)}
                      onToggleSave={handleToggleSave}
                      onViewDetail={setDetailPlace}
                      onAddToItinerary={handleAddToItinerary}
                      onThrowToVoting={activeTab === 'restoran' ? handleThrowToVoting : undefined}
                      isAddedToTrip={addedToTripIds.includes(place.id)}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
                    <p className="text-xs text-slate-500 tabular-nums">
                      Menampilkan{' '}
                      <strong className="text-[#0F172A]">
                        {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                        {Math.min(currentPage * ITEMS_PER_PAGE, filteredPlaces.length)}
                      </strong>{' '}
                      dari <strong className="text-[#0F172A]">{filteredPlaces.length}</strong> tempat
                      • Halaman {currentPage}/{totalPages}
                    </p>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => {
                          goToPage(currentPage - 1);
                          document
                            .getElementById('places-discovery-grid')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                        aria-label="Halaman sebelumnya"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(
                          (pageNum) =>
                            pageNum === 1 ||
                            pageNum === totalPages ||
                            Math.abs(pageNum - currentPage) <= 1
                        )
                        .map((pageNum, index, arr) => {
                          const prev = arr[index - 1];
                          const showEllipsis = prev && pageNum - prev > 1;
                          return (
                            <React.Fragment key={pageNum}>
                              {showEllipsis && (
                                <span className="px-1 text-xs text-slate-400">...</span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  goToPage(pageNum);
                                  document
                                    .getElementById('places-discovery-grid')
                                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                                className={`h-8 min-w-8 rounded-full px-2.5 text-xs font-bold tabular-nums transition ${
                                  currentPage === pageNum
                                    ? 'bg-[#0F172A] text-white'
                                    : 'border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {pageNum}
                              </button>
                            </React.Fragment>
                          );
                        })}

                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => {
                          goToPage(currentPage + 1);
                          document
                            .getElementById('places-discovery-grid')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                        aria-label="Halaman berikutnya"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          <JourneyScrollTimeline activeInviteCode={activeInviteCode} />
        </motion.main>
      )}
      </AnimatePresence>

      {/* MODALS */}
      <PlaceDetailModal
        key={detailPlace?.id || 'place-detail'}
        place={detailPlace}
        onClose={() => setDetailPlace(null)}
        onAddToItinerary={handleAddToItinerary}
        onThrowToVoting={activeTab === 'restoran' ? handleThrowToVoting : undefined}
        onPlaceUpdated={(updated) => {
          setDetailPlace(updated);
          setPlaces((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          showToast(`Data & galeri "${updated.name}" diperbarui!`);
        }}
      />

      <CreateReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        defaultCategory={activeTab === 'restoran' ? 'restoran' : 'cafe'}
        defaultReporter={nickname}
        onSubmitReport={async (input) => {
          const created = await reportNewPlace(input);
          await refreshPlaces();
          setLiveRadarAlert(created);
          showToast(`"${created.name}" berhasil masuk Radar Live Sabang – Merauke!`);
        }}
      />

      <SavedWishlistDrawer
        isOpen={savedDrawerOpen}
        onClose={() => setSavedDrawerOpen(false)}
        savedPlaces={savedPlaces}
        onRemoveSaved={handleToggleSave}
        onAddToItinerary={handleAddToItinerary}
      />

      <CreateTripModal
        isOpen={createTripOpen}
        onClose={() => setCreateTripOpen(false)}
        activeInviteCode={activeInviteCode}
        onOpenExistingTrip={(code) => {
          setCreateTripOpen(false);
          router.push(`/trip/${code}`);
        }}
        onCreateTrip={async (input) => {
          const code = `${input.destination_city.slice(0, 4).toUpperCase()}${Math.floor(
            10 + Math.random() * 89
          )}`;
          await createOrLoadTripWorkspace(code, input);
          setActiveInviteCode(code);
          setActiveCodeState(code);
          setCreateTripOpen(false);
          router.push(`/trip/${code}`);
        }}
      />

      {/* GLASSMORPHIC TRAI AI • ASISTEN PERJALANAN POP-UP PANEL */}
      <AnimatePresence>
        {traiModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-md sm:p-4"
            onClick={() => setTraiModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="tripwe-scroll max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/60 bg-white/95 p-4 shadow-2xl backdrop-blur-xl sm:p-6"
            >
              <div className="mb-3 flex items-start justify-between gap-3 sm:mb-4 sm:gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-[11px] font-bold text-[#4F46E5] sm:text-xs">
                    <Sparkles className="h-3.5 w-3.5" />
                    TRAI AI • Asisten &amp; Ngobrol
                  </span>
                  <h2 className="mt-1.5 font-display text-base font-bold text-[#0F172A] sm:mt-2 sm:text-xl">
                    Ngobrol Santai, Rancang Rute &amp; Cari Tempat
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTraiModalOpen(false)}
                  aria-label="Tutup TRAI AI"
                  className="rounded-full border border-[#E2E8F0] bg-white p-2 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <MaiAFloatingWidget
                variant="expanded"
                activeTab={activeTab}
                selectedCity={selectedCity}
                onAiSearchResult={(res) => {
                  if (res.recommendations && res.recommendations.length > 0) {
                    setAiResult(res);
                  }
                }}
                onAddToItinerary={handleAddToItinerary}
                onThrowToVoting={handleThrowToVoting}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING TRAI TRIGGER PILL (only appears after scrolling past the hero so hero corner 01 stays clean) */}
      <AnimatePresence>
        {scrolledPastHero && !traiModalOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.88, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 14 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setTraiModalOpen(true)}
            aria-label="Buka TRAI AI Asisten Perjalanan"
            className="fixed bottom-3.5 right-3.5 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0F172A]/92 px-3.5 py-2 text-white shadow-2xl backdrop-blur-md transition hover:bg-[#4F46E5] sm:bottom-6 sm:right-6 sm:gap-2 sm:rounded-2xl sm:px-5 sm:py-3"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="font-display text-xs font-bold tracking-tight sm:text-base">TRAI</span>
            <Sparkles className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400 sm:h-4.5 sm:w-4.5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* RESTORAN NOIR JAZZ LOUNGE BACKSOUND */}
      <RestaurantNoirAudioPlayer isActive={activeTab === 'restoran'} />

      {/* BACK TO TOP SMOOTH SCROLL */}
      <BackToTopButton />

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            transition={{ duration: 0.25, ease: TRIPWE_EASE }}
            className="fixed right-6 top-24 z-50 flex items-center gap-2 rounded-full bg-[#0F172A] px-5 py-3 text-xs font-semibold text-white shadow-2xl"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
