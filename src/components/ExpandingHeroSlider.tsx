'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Navigation,
  Plus,
  Search,
  Sparkles,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import MaiAFloatingWidget from '@/components/MaiAFloatingWidget';
import { TRIPWE_EASE } from '@/components/MotionPrimitives';
import type { DashboardTab, MaiaApiResponse, Place } from '@/types/tripwe';

export interface HeroSlideItem {
  id: string;
  titlePrefix: string;
  titleHighlight: string;
  location: string;
  badge: string;
  description: string;
  priceLabel: string;
  image: string;
  ctaLabel: '+ Itinerary' | 'Lempar ke Voting';
  place: Place;
}

interface TabHeroConfig {
  slides: HeroSlideItem[];
  traiGreeting: string;
  traiQuickPrompts: string[];
  searchDefaults: {
    segment1Label: string;
    segment1Placeholder: string;
    segment2Label: string;
    segment2Placeholder: string;
    segment3Label: string;
    segment3Placeholder: string;
    buttonLabel: string;
  };
}

const SLIDE_DURATION_MS = 6000;

const HERO_TAB_CONFIG: Record<'liburan' | 'restoran' | 'cafe', TabHeroConfig> = {
  liburan: {
    traiGreeting: 'Hai! Saya TRAI, mau liburan ke mana bareng teman?',
    traiQuickPrompts: ['Rute Jogja 3 Hari', 'Wisata Alam'],
    searchDefaults: {
      segment1Label: 'Lokasi',
      segment1Placeholder: 'Yogyakarta',
      segment2Label: 'Mood',
      segment2Placeholder: 'Santai & Alam',
      segment3Label: 'Budget',
      segment3Placeholder: 'Rp 500rb – Rp 1jt',
      buttonLabel: 'Cari Destinasi',
    },
    slides: [
      {
        id: 'borobudur-resor',
        titlePrefix: 'Candi Borobudur &',
        titleHighlight: 'Resor',
        location: 'Yogyakarta • Magelang',
        badge: 'Terpopuler • Warisan Dunia',
        description:
          'Nikmati matahari terbit di mahakarya batu vulkanik Nusantara dipadu resor tenang berlatar bukit Menoreh untuk liburan tanpa drama.',
        priceLabel: 'Rp 350.000 / orang',
        image: '/images/hero-liburan.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-w-1',
          slug: 'candi-borobudur-dan-resor',
          name: 'Candi Borobudur & Resor',
          category: 'wisata',
          city: 'Yogyakarta',
          province: 'Jawa Tengah',
          address: 'Jl. Badrawati, Borobudur, Magelang (Akses Yogyakarta)',
          description:
            'Paket sunrise Candi Borobudur dengan akses resor tenang berlatar perbukitan Menoreh.',
          image_url: '/images/hero-liburan.jpg',
          lat: -7.6079,
          lng: 110.2038,
          rating: 4.9,
          review_count: 24310,
          price_per_person: 350000,
          mood_tags: ['santai', 'alam', 'budaya', 'sunrise'],
          facilities: { outdoor: true, parking: true, photo_spot: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: 'Terpopuler',
          opening_hours: '05:30 – 17:30 WIB',
          reported_by: null,
          created_at: '2026-12-01T08:00:00Z',
        },
      },
      {
        id: 'tebing-breksi',
        titlePrefix: 'Panorama Tebing',
        titleHighlight: 'Breksi',
        location: 'Sleman • Yogyakarta',
        badge: '98% Mood • Alam & Foto',
        description:
          'Tebing kapur artistik dengan amfiteater terbuka dan lanskap Candi Prambanan serta Gunung Merapi dari ketinggian.',
        priceLabel: 'Rp 25.000 / orang',
        image: '/images/wisata-prambanan.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-w-2',
          slug: 'tebing-breksi-sleman',
          name: 'Tebing Breksi',
          category: 'wisata',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Desa Lengkong, Sambirejo, Prambanan, Sleman',
          description:
            'Spot panorama tebing batu kapur artistik favorit untuk menikmati senja dan pemandangan Merapi.',
          image_url: '/images/wisata-prambanan.jpg',
          lat: -7.7816,
          lng: 110.5046,
          rating: 4.8,
          review_count: 16890,
          price_per_person: 25000,
          mood_tags: ['alam', 'sunset', 'santai', 'foto'],
          facilities: { outdoor: true, parking: true, photo_spot: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: '98% Mood',
          opening_hours: '06:00 – 20:00 WIB',
          reported_by: null,
          created_at: '2026-12-02T08:00:00Z',
        },
      },
      {
        id: 'kopi-klotok-pakem',
        titlePrefix: 'Kopi Klotok',
        titleHighlight: 'Pakem',
        location: 'Kaliurang • Yogyakarta',
        badge: 'Legendaris • Sawah Merapi',
        description:
          'Sarapan hangat di pendopo joglo tepi sawah dengan pisang goreng renyah, sayur lodeh rumahan, dan semilir angin Merapi.',
        priceLabel: 'Rp 45.000 / orang',
        image: '/images/wisata-ubud.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-w-3',
          slug: 'kopi-klotok-pakem-jogja',
          name: 'Kopi Klotok Pakem',
          category: 'wisata',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Kaliurang Km 16, Pakembinangun, Pakem, Sleman',
          description:
            'Wisata kuliner & sawah legendaris di kaki Gunung Merapi dengan suasana pedesaan autentik.',
          image_url: '/images/wisata-ubud.jpg',
          lat: -7.6562,
          lng: 110.4227,
          rating: 4.9,
          review_count: 19450,
          price_per_person: 45000,
          mood_tags: ['santai', 'alam', 'keluarga', 'adem'],
          facilities: { outdoor: true, kids_area: true, parking: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: 'Terpopuler',
          opening_hours: '07:00 – 21:30 WIB',
          reported_by: null,
          created_at: '2026-12-03T08:00:00Z',
        },
      },
      {
        id: 'heha-sky-view',
        titlePrefix: 'HeHa Sky',
        titleHighlight: 'View',
        location: 'Gunungkidul • Yogyakarta',
        badge: 'Sunset Spot • Citylight',
        description:
          'Teras langit berpanorama 360 derajat kota Yogyakarta, lengkap dengan sky glass, food stall, dan spot santai senja bareng grup.',
        priceLabel: 'Rp 65.000 / orang',
        image: '/images/wisata-lembang.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-w-4',
          slug: 'heha-sky-view-jogja',
          name: 'HeHa Sky View',
          category: 'wisata',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Dlingo-Patuk No.2, Patuk, Gunungkidul',
          description:
            'Destinasi panorama perbukitan selatan Jogja dengan sky bridge dan area kuliner malam.',
          image_url: '/images/wisata-lembang.jpg',
          lat: -7.8494,
          lng: 110.4783,
          rating: 4.8,
          review_count: 14220,
          price_per_person: 65000,
          mood_tags: ['sunset', 'santai', 'estetik', 'grup'],
          facilities: { outdoor: true, parking: true, photo_spot: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: 'Sunset Spot',
          opening_hours: '10:00 – 21:00 WIB',
          reported_by: null,
          created_at: '2026-12-04T08:00:00Z',
        },
      },
    ],
  },
  restoran: {
    traiGreeting: 'Hai! Saya TRAI, lagi pengin makan apa bareng grup?',
    traiQuickPrompts: ['Resto Keluarga', 'Kuliner Tradisional'],
    searchDefaults: {
      segment1Label: 'Lokasi',
      segment1Placeholder: 'Yogyakarta',
      segment2Label: 'Mood',
      segment2Placeholder: 'Keluarga & Adem',
      segment3Label: 'Budget',
      segment3Placeholder: 'Rp 35rb – Rp 100rb',
      buttonLabel: 'Cari Restoran',
    },
    slides: [
      {
        id: 'omah-kecebong',
        titlePrefix: 'Omah Kecebong',
        titleHighlight: 'Resto',
        location: 'Sleman • Yogyakarta',
        badge: 'Keluarga • Pendopo Asri',
        description:
          'Restoran kampung tradisional berpendopo limasan di tengah sawah hijau dengan sajian prasmanan Nusantara dan area bermain anak.',
        priceLabel: 'Rp 65.000 / orang',
        image: '/images/hero-omah-kecebong.jpg',
        ctaLabel: 'Lempar ke Voting',
        place: {
          id: 'hero-r-1',
          slug: 'omah-kecebong-resto',
          name: 'Omah Kecebong Resto',
          category: 'restoran',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Sendari, Tirtoadi, Mlati, Sleman, Yogyakarta',
          description:
            'Resto keluarga bernuansa desa Jawa asri dengan pendopo limasan dan sajian tradisional.',
          image_url: '/images/hero-omah-kecebong.jpg',
          lat: -7.7218,
          lng: 110.3352,
          rating: 4.9,
          review_count: 4210,
          price_per_person: 65000,
          mood_tags: ['keluarga', 'adem', 'grup', 'nusantara'],
          facilities: { outdoor: true, kids_area: true, group_table: true, halal: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: 'Keluarga',
          opening_hours: '09:00 – 21:00 WIB',
          reported_by: null,
          created_at: '2026-12-01T09:00:00Z',
        },
      },
      {
        id: 'mang-engking',
        titlePrefix: 'Gubug Makan Mang',
        titleHighlight: 'Engking',
        location: 'Soragan • Yogyakarta',
        badge: 'Baru Buka • Kolam Koi',
        description:
          'Gubug bambu romantis dan lapang di atas kolam ikan mas dengan udang bakar madu favorit makan malam rombongan.',
        priceLabel: 'Rp 90.000 / orang',
        image: '/images/resto-bambu-jogja.jpg',
        ctaLabel: 'Lempar ke Voting',
        place: {
          id: 'hero-r-2',
          slug: 'gubug-makan-mang-engking',
          name: 'Gubug Makan Mang Engking',
          category: 'restoran',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Soragan No.13, Kembang, Ngestiharjo, Bantul',
          description:
            'Restoran saung bambu di atas kolam luas dengan udang bakar madu & gurame spesial grup.',
          image_url: '/images/resto-bambu-jogja.jpg',
          lat: -7.7985,
          lng: 110.3418,
          rating: 4.8,
          review_count: 8930,
          price_per_person: 90000,
          mood_tags: ['keluarga', 'grup', 'adem', 'seafood'],
          facilities: { outdoor: true, koi_pond: true, kids_area: true, group_table: true, halal: true },
          is_newly_opened: true,
          source_type: 'curated',
          status_badge: 'Baru Buka',
          opening_hours: '10:00 – 22:00 WIB',
          reported_by: null,
          created_at: '2026-12-07T09:00:00Z',
        },
      },
      {
        id: 'joglo-pari-sewu-hero',
        titlePrefix: 'Joglo Pari',
        titleHighlight: 'Sewu',
        location: 'Kalasan • Yogyakarta',
        badge: 'Keluarga • Tepi Sungai',
        description:
          'Saung kayu teduh di tepi aliran sungai dengan menu rumahan autentik dan ruang terbuka nyaman untuk anak-anak.',
        priceLabel: 'Rp 65.000 / orang',
        image: '/images/resto-kampung-daun.jpg',
        ctaLabel: 'Lempar ke Voting',
        place: {
          id: 'b2000001-0000-4000-8000-000000000006',
          slug: 'joglo-pari-sewu-sleman',
          name: 'Joglo Pari Sewu Tepi Sungai',
          category: 'restoran',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Bromonilan, Purwomartani, Kalasan, Sleman',
          description:
            'Resto taman tepi sungai dengan saung kayu, playground anak, dan sajian mangut lele asap favorit rombongan.',
          image_url: '/images/resto-kampung-daun.jpg',
          lat: -7.7568,
          lng: 110.4495,
          rating: 4.8,
          review_count: 2670,
          price_per_person: 65000,
          mood_tags: ['keluarga', 'adem', 'tenang', 'grup', 'alam'],
          facilities: { outdoor: true, kids_area: true, group_table: true, halal: true, parking: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: 'Keluarga',
          opening_hours: '09:00 – 21:00 WIB',
          reported_by: null,
          created_at: '2026-11-28T08:00:00Z',
        },
      },
      {
        id: 'serambi-menteng-hero',
        titlePrefix: 'Serambi Heritage',
        titleHighlight: 'Dining',
        location: 'Menteng • Jakarta',
        badge: 'Baru Buka • Meja Grup',
        description:
          'Halaman tropis elegan dengan sajian Nusantara modern dan ruang privat ber-AC untuk jamuan makan malam bersama.',
        priceLabel: 'Rp 98.000 / orang',
        image: '/images/resto-jakarta-heritage.jpg',
        ctaLabel: 'Lempar ke Voting',
        place: {
          id: 'b2000001-0000-4000-8000-000000000003',
          slug: 'serambi-menteng-heritage',
          name: 'Serambi Menteng Heritage Dining',
          category: 'restoran',
          city: 'Jakarta',
          province: 'DKI Jakarta',
          address: 'Jl. Teuku Umar No.18, Menteng, Jakarta Pusat',
          description:
            'Restoran Nusantara kontemporer dengan halaman kolonial teduh, ruang privat ber-AC, ideal untuk makan malam grup.',
          image_url: '/images/resto-jakarta-heritage.jpg',
          lat: -6.1912,
          lng: 106.8351,
          rating: 4.9,
          review_count: 2910,
          price_per_person: 175000,
          mood_tags: ['elegan', 'grup', 'keluarga', 'malam', 'nusantara'],
          facilities: { outdoor: true, wifi: true, private_room: true, group_table: true, ac: true },
          is_newly_opened: true,
          source_type: 'curated',
          status_badge: 'Baru Buka',
          opening_hours: '11:00 – 22:30 WIB',
          reported_by: null,
          created_at: '2026-12-08T08:00:00Z',
        },
      },
    ],
  },
  cafe: {
    traiGreeting: 'Hai! Saya TRAI, butuh kafe tenang buat WFC atau nongkrong?',
    traiQuickPrompts: ['Kafe WFC Tenang', 'Baru Buka Terdekat'],
    searchDefaults: {
      segment1Label: 'Jarak',
      segment1Placeholder: 'Terdekat 0 – 5 km',
      segment2Label: 'Mood',
      segment2Placeholder: 'Tenang & WFC',
      segment3Label: 'Budget',
      segment3Placeholder: 'Rp 20rb – Rp 50rb',
      buttonLabel: 'Cari Kafe',
    },
    slides: [
      {
        id: 'klinik-kopi',
        titlePrefix: 'Klinik',
        titleHighlight: 'Kopi',
        location: 'Sleman • 350 m',
        badge: '350 m • Baru Buka',
        description:
          'Ruang seduh tenang bergaya indoor-outdoor dengan kurasi biji single-origin Nusantara, Wi-Fi cepat, dan suasana fokus tanpa bising.',
        priceLabel: 'Rp 35.000 / orang',
        image: '/images/hero-cafe.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-c-1',
          slug: 'klinik-kopi-jogja',
          name: 'Klinik Kopi',
          category: 'cafe',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Kaliurang Km 7.8, Gang Bima, Sleman, Yogyakarta',
          description:
            'Kafe artisan tenang dengan seduhan manual Nusantara, Wi-Fi cepat, dan meja kayu nyaman untuk WFC.',
          image_url: '/images/hero-cafe.jpg',
          lat: -7.7819,
          lng: 110.3759,
          rating: 4.9,
          review_count: 5410,
          price_per_person: 35000,
          mood_tags: ['tenang', 'wfc', 'kopi', 'fokus'],
          facilities: { wifi: true, wifi_mbps: 180, power_outlets: true, outdoor: true },
          is_newly_opened: true,
          source_type: 'community_report',
          status_badge: 'Baru Buka',
          opening_hours: '08:00 – 21:00 WIB',
          reported_by: 'Marchelino',
          created_at: '2026-12-10T04:00:00Z',
          distance_meters: 350,
        },
      },
      {
        id: 'space-roastery',
        titlePrefix: 'Space',
        titleHighlight: 'Roastery',
        location: 'Pogung • 1.2 km',
        badge: '1.2 km • WFC',
        description:
          'Specialty roastery favorit remote worker Jogja dengan kursi ergonomis, colokan di setiap sudut meja, dan koneksi fiber 200 Mbps.',
        priceLabel: 'Rp 42.000 / orang',
        image: '/images/cafe-jogja-wfc.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-c-2',
          slug: 'space-roastery-jogja',
          name: 'Space Roastery',
          category: 'cafe',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Gang Loncang No.88, Rogoyudan, Sinduadi, Sleman',
          description:
            'Roastery luas dan terang yang dirancang khusus untuk produktivitas WFC dan diskusi santai.',
          image_url: '/images/cafe-jogja-wfc.jpg',
          lat: -7.7745,
          lng: 110.3728,
          rating: 4.9,
          review_count: 4180,
          price_per_person: 42000,
          mood_tags: ['wfc', 'fokus', 'kopi', 'adem'],
          facilities: { wifi: true, wifi_mbps: 200, power_outlets: true, outdoor: true, ac: true },
          is_newly_opened: false,
          source_type: 'curated',
          status_badge: 'WFC',
          opening_hours: '07:00 – 23:00 WIB',
          reported_by: null,
          created_at: '2026-12-02T08:00:00Z',
          distance_meters: 1200,
        },
      },
      {
        id: 'filosofi-kopi',
        titlePrefix: 'Filosofi',
        titleHighlight: 'Kopi',
        location: 'Palagan • 2.8 km',
        badge: '2.8 km • Baru Buka',
        description:
          'Joglo modern berpadu halaman hijau teduh di utara Jogja, lengkap dengan area outdoor asri dan signature Tiwus.',
        priceLabel: 'Rp 40.000 / orang',
        image: '/images/cafe-bandung-pine.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'hero-c-3',
          slug: 'filosofi-kopi-jogja',
          name: 'Filosofi Kopi',
          category: 'cafe',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Pandhawa No.001/17, Sariharjo, Ngaglik, Sleman',
          description:
            'Kafe joglo estetik berhalaman luas dengan area indoor-outdoor sejuk untuk nongkrong & kerja.',
          image_url: '/images/cafe-bandung-pine.jpg',
          lat: -7.7602,
          lng: 110.3795,
          rating: 4.8,
          review_count: 6720,
          price_per_person: 40000,
          mood_tags: ['santai', 'adem', 'wfc', 'kopi'],
          facilities: { wifi: true, wifi_mbps: 130, power_outlets: true, outdoor: true },
          is_newly_opened: true,
          source_type: 'community_report',
          status_badge: 'Baru Buka',
          opening_hours: '08:00 – 23:00 WIB',
          reported_by: 'Nadia Putri',
          created_at: '2026-12-09T09:00:00Z',
          distance_meters: 2800,
        },
      },
      {
        id: 'ruang-seduh-hero',
        titlePrefix: 'Ruang Seduh',
        titleHighlight: 'Kotabaru',
        location: 'Kotabaru • 350 m',
        badge: '350 m • WFC 200 Mbps',
        description:
          'Kafe WFC di kawasan heritage Kotabaru dengan Wi-Fi 200 Mbps simetris, colokan di tiap meja kayu, dan taman teduh.',
        priceLabel: 'Rp 42.000 / orang',
        image: '/images/cafe-jakarta-roastery.jpg',
        ctaLabel: '+ Itinerary',
        place: {
          id: 'c3000001-0000-4000-8000-000000000001',
          slug: 'ruang-seduh-kotabaru-jogja',
          name: 'Ruang Seduh Kotabaru',
          category: 'cafe',
          city: 'Yogyakarta',
          province: 'DI Yogyakarta',
          address: 'Jl. Suroto No.7, Kotabaru, Yogyakarta',
          description:
            'Kafe WFC favorit di Kotabaru dengan Wi-Fi 200 Mbps simetris, colokan di tiap meja kayu, dan taman indoor-outdoor.',
          image_url: '/images/cafe-jakarta-roastery.jpg',
          lat: -7.7865,
          lng: 110.3752,
          rating: 4.9,
          review_count: 1480,
          price_per_person: 42000,
          mood_tags: ['wfc', 'tenang', 'adem', 'kopi', 'fokus'],
          facilities: { wifi: true, wifi_mbps: 200, power_outlets: true, outdoor: true, ac: true },
          is_newly_opened: true,
          source_type: 'community_report',
          status_badge: 'Baru Buka',
          opening_hours: '07:00 – 23:00 WIB',
          reported_by: 'Marchelino',
          created_at: '2026-12-10T03:00:00Z',
          distance_meters: 350,
        },
      },
    ],
  },
};

interface ExpandingHeroSliderProps {
  activeTab: DashboardTab;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  selectedMood: string;
  onSelectMood: (mood: string) => void;
  maxBudget: string;
  onChangeMaxBudget: (budget: string) => void;
  maxDistanceMeters: number;
  onChangeMaxDistanceMeters: (meters: number) => void;
  onSearchClick: () => void;
  onAskMaiaSearch: () => void;
  onAiSearchResult: (res: MaiaApiResponse) => void;
  onAddToItinerary: (place: Place) => void;
  onThrowToVoting?: (place: Place) => void;
  onViewDetail: (place: Place) => void;
  traiOpen: boolean;
  onTraiOpenChange: (open: boolean) => void;
}

export default function ExpandingHeroSlider({
  activeTab,
  selectedCity,
  onSelectCity,
  selectedMood,
  onSelectMood,
  maxBudget,
  onChangeMaxBudget,
  maxDistanceMeters,
  onChangeMaxDistanceMeters,
  onSearchClick,
  onAskMaiaSearch,
  onAiSearchResult,
  onAddToItinerary,
  onThrowToVoting,
  onViewDetail,
  traiOpen,
  onTraiOpenChange,
}: ExpandingHeroSliderProps) {
  const tabKey = activeTab === 'restoran' ? 'restoran' : activeTab === 'cafe' ? 'cafe' : 'liburan';
  const config = HERO_TAB_CONFIG[tabKey];
  const slides = config.slides;

  const [activeIndex, setActiveIndex] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const safeIndex = activeIndex % slides.length;
  const activeSlide = slides[safeIndex];

  const queueSlides = useMemo(
    () => [1, 2, 3].map((offset) => slides[(safeIndex + offset) % slides.length]),
    [slides, safeIndex]
  );

  const goToIndex = useCallback(
    (nextIndex: number) => {
      setActiveIndex(((nextIndex % slides.length) + slides.length) % slides.length);
      setElapsedMs(0);
    },
    [slides.length]
  );

  const handleNext = useCallback(() => {
    goToIndex(safeIndex + 1);
  }, [goToIndex, safeIndex]);

  const handlePrev = useCallback(() => {
    goToIndex(safeIndex - 1);
  }, [goToIndex, safeIndex]);

  // 6-second auto-advance timer that cleanly pauses on hover
  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setElapsedMs((prev) => {
        if (prev + 60 >= SLIDE_DURATION_MS) {
          setActiveIndex((idx) => (idx + 1) % slides.length);
          return 0;
        }
        return prev + 60;
      });
    }, 60);
    return () => clearInterval(interval);
  }, [isHovered, slides.length]);

  const progressPercent = Math.min(100, (elapsedMs / SLIDE_DURATION_MS) * 100);
  const formattedCounter = `${String(safeIndex + 1).padStart(2, '0')} / ${String(
    slides.length
  ).padStart(2, '0')}`;

  return (
    <section
      aria-label="Hero Slider Interaktif spotly"
      className="mx-auto mt-4 max-w-[1380px] px-4 sm:px-6 lg:px-8"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative">
        <LayoutGroup id={`hero-group-${tabKey}`}>
          {/* Widescreen Full-Bleed Morphing Hero Canvas */}
          <div className="relative min-h-[560px] w-full overflow-hidden rounded-[28px] border border-[#E2E8F0] bg-[#EEF2FF] shadow-lg sm:min-h-[600px] lg:min-h-[650px]">
            {/* Top Auto-Advance Progress Indicator */}
            <div className="absolute left-0 right-0 top-0 z-30 h-[3.5px] bg-white/40">
              <div
                className="h-full bg-gradient-to-r from-[#4F46E5] via-indigo-500 to-emerald-400 transition-[width] duration-75 ease-linear"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Preload upcoming slide images silently to prevent flicker during morph */}
            <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
              {queueSlides.slice(0, 2).map((preload) => (
                <Image
                  key={`preload-${preload.id}`}
                  src={preload.image}
                  alt=""
                  width={32}
                  height={32}
                  priority
                />
              ))}
            </div>

            {/* Fullscreen Morphing Background (layoutId matched with clicked preview card) */}
            <div className="absolute inset-0 z-0">
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={`${tabKey}-${activeSlide.id}`}
                  layoutId={`hero-card-${tabKey}-${activeSlide.id}`}
                  initial={{ opacity: 0.72, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.3 }}
                  transition={{ type: 'spring', stiffness: 250, damping: 28 }}
                  className="absolute inset-0 overflow-hidden rounded-[28px]"
                >
                  <Image
                    src={activeSlide.image}
                    alt={`${activeSlide.titlePrefix} ${activeSlide.titleHighlight}`}
                    fill
                    priority
                    className="object-cover object-center"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Soft pastel lavender-to-transparent overlay on the left for legible Dark Navy & Indigo text */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(95deg, rgba(238,242,255,0.96) 0%, rgba(238,242,255,0.90) 34%, rgba(238,242,255,0.70) 56%, rgba(238,242,255,0.18) 80%, rgba(15,23,42,0.15) 100%)',
                }}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent" />
            </div>

            {/* TOP-RIGHT: Floating TRAI • Asisten Perjalanan Widget (top-6 right-8) */}
            <div className="relative z-30 px-5 pt-6 sm:px-8 lg:absolute lg:right-8 lg:top-6 lg:p-0">
              <MaiAFloatingWidget
                variant="hero"
                activeTab={activeTab}
                selectedCity={selectedCity}
                isOpen={traiOpen}
                onOpenChange={onTraiOpenChange}
                customGreeting={config.traiGreeting}
                customQuickPrompts={config.traiQuickPrompts}
                onAiSearchResult={onAiSearchResult}
                onAddToItinerary={onAddToItinerary}
                onThrowToVoting={tabKey === 'restoran' ? onThrowToVoting : undefined}
              />
            </div>

            {/* LEFT CONTENT: Staggered Vertical Text & Primary CTA */}
            <div className="relative z-20 flex max-w-2xl flex-col justify-between px-6 pb-8 pt-6 sm:px-10 lg:min-h-[650px] lg:px-12 lg:pb-24 lg:pt-14">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${tabKey}-${activeSlide.id}-text`}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  variants={{
                    hidden: {},
                    visible: { transition: { staggerChildren: 0.07 } },
                    exit: { opacity: 0, transition: { duration: 0.16 } },
                  }}
                >
                  {/* Location Pill + Social Proof Badge */}
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.45, ease: TRIPWE_EASE },
                      },
                    }}
                    className="flex flex-wrap items-center gap-2.5"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-[#4F46E5] shadow-2xs backdrop-blur-sm">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{activeSlide.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/95 px-3 py-1.5 text-[11px] font-bold text-emerald-700 shadow-2xs">
                      <Sparkles className="h-3 w-3" />
                      <span>{activeSlide.badge}</span>
                    </span>
                  </motion.div>

                  {/* Display Headline (Dark Navy + Royal Indigo final keyword) */}
                  <motion.h1
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.5, ease: TRIPWE_EASE },
                      },
                    }}
                    className="mt-5 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[48px]"
                  >
                    {activeSlide.titlePrefix}{' '}
                    <span className="text-[#4F46E5]">{activeSlide.titleHighlight}</span>
                  </motion.h1>

                  {/* Concise Description */}
                  <motion.p
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.5, ease: TRIPWE_EASE },
                      },
                    }}
                    className="mt-4 max-w-lg text-sm leading-relaxed text-slate-700 sm:text-base"
                  >
                    {activeSlide.description}
                  </motion.p>

                  {/* Price & Primary CTA Buttons */}
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.5, ease: TRIPWE_EASE },
                      },
                    }}
                    className="mt-6 flex flex-wrap items-center gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (activeSlide.ctaLabel === 'Lempar ke Voting' && onThrowToVoting) {
                          onThrowToVoting(activeSlide.place);
                        } else {
                          onAddToItinerary(activeSlide.place);
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-6 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-[#4F46E5] active:scale-[0.98] sm:text-sm"
                    >
                      {activeSlide.ctaLabel === 'Lempar ke Voting' ? (
                        <Vote className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      <span>{activeSlide.ctaLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onViewDetail(activeSlide.place)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/95 px-5 py-3 text-xs font-bold text-[#0F172A] shadow-sm backdrop-blur-sm transition hover:border-[#4F46E5]/40 hover:text-[#4F46E5] sm:text-sm"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Lihat Detail</span>
                    </button>

                    <span className="tabular-nums rounded-full border border-white/80 bg-white/90 px-4 py-2.5 font-display text-xs font-extrabold text-[#0F172A] shadow-2xs backdrop-blur-sm">
                      {activeSlide.priceLabel}
                    </span>
                  </motion.div>

                  {/* Social Proof Micro Row + Slide Counter on Mobile */}
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.45, ease: TRIPWE_EASE },
                      },
                    }}
                    className="mt-6 flex flex-wrap items-center gap-3"
                  >
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/90 py-1 pl-1.5 pr-3.5 shadow-2xs backdrop-blur-sm">
                      <div className="flex -space-x-1.5">
                        {[
                          { init: 'M', bg: 'bg-[#4F46E5]' },
                          { init: 'N', bg: 'bg-sky-500' },
                          { init: 'R', bg: 'bg-emerald-500' },
                          { init: 'A', bg: 'bg-amber-500' },
                        ].map((av) => (
                          <span
                            key={av.init}
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-white ${av.bg}`}
                          >
                            {av.init}
                          </span>
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-[#0F172A]">
                        Dipercaya <span className="font-bold text-[#4F46E5]">25k+</span> Traveler Happy
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-2xs">
                      <Users className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Sabang – Merauke</span>
                    </span>
                  </motion.div>
                </motion.div>
              </AnimatePresence>

              {/* Mobile Controls: Compact Arrows & Dot Indicators */}
              <div className="mt-6 flex items-center justify-between gap-4 pb-8 lg:hidden">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Slide sebelumnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/90 text-[#0F172A] shadow-md backdrop-blur-sm"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Slide berikutnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/90 text-[#0F172A] shadow-md backdrop-blur-sm"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToIndex(idx)}
                      aria-label={`Pilih slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeIndex ? 'w-6 bg-[#4F46E5]' : 'w-2 bg-white/80'
                      }`}
                    />
                  ))}
                </div>

                <span className="tabular-nums rounded-full bg-white/90 px-3 py-1 font-display text-xs font-extrabold text-[#0F172A]">
                  {formattedCounter}
                </span>
              </div>
            </div>

            {/* DESKTOP RIGHT-BOTTOM: 3 Interactive Preview Card Queue (bottom-24 right-8) */}
            <div className="hidden lg:absolute lg:bottom-24 lg:right-8 lg:z-20 lg:flex lg:flex-col lg:items-end">
              <div className="flex items-end gap-3.5">
                {queueSlides.map((slide) => {
                  const targetIdx = slides.findIndex((s) => s.id === slide.id);
                  return (
                    <motion.button
                      key={`${tabKey}-${slide.id}`}
                      type="button"
                      layoutId={`hero-card-${tabKey}-${slide.id}`}
                      onClick={() => goToIndex(targetIdx)}
                      whileHover={{ y: -6, scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                      className="group relative h-[200px] w-[150px] shrink-0 overflow-hidden rounded-2xl border-2 border-white/85 bg-slate-900 text-left shadow-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                      title={`Lihat ${slide.titlePrefix} ${slide.titleHighlight}`}
                    >
                      <Image
                        src={slide.image}
                        alt={`${slide.titlePrefix} ${slide.titleHighlight}`}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />

                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-bold text-[#0F172A] shadow-2xs backdrop-blur-xs">
                        {slide.badge.split('•')[0].trim()}
                      </span>

                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <span className="block truncate text-[10px] font-medium text-indigo-200">
                          {slide.location}
                        </span>
                        <span className="mt-0.5 line-clamp-2 font-display text-xs font-bold leading-snug text-white">
                          {slide.titlePrefix} {slide.titleHighlight}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Navigation Arrows + Progress Divider + Slide Counter (01 / 04) */}
              <div className="mt-4 flex w-full items-center gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Slide sebelumnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/90 text-[#0F172A] shadow-md backdrop-blur-sm transition hover:bg-[#4F46E5] hover:text-white active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Slide berikutnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/90 text-[#0F172A] shadow-md backdrop-blur-sm transition hover:bg-[#4F46E5] hover:text-white active:scale-95"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/50">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${((safeIndex + 1) / slides.length) * 100}%` }}
                  />
                </div>

                <motion.span
                  key={`${tabKey}-${safeIndex}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="tabular-nums rounded-full border border-white/75 bg-white/90 px-3.5 py-1 font-display text-sm font-extrabold text-[#0F172A] shadow-sm backdrop-blur-sm"
                >
                  {formattedCounter}
                </motion.span>
              </div>
            </div>
          </div>
        </LayoutGroup>

        {/* OVERLAPPING BOTTOM CENTER CAPSULE SEARCH BAR (-bottom-8) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15, ease: TRIPWE_EASE }}
          className="relative z-30 mx-auto -mt-8 max-w-5xl px-2 sm:px-6"
        >
          <div className="flex flex-col items-stretch gap-2 rounded-3xl border border-[#E2E8F0] bg-white p-2.5 shadow-xl lg:flex-row lg:items-center lg:rounded-full lg:p-2">
            {/* Segment 1: Location / Distance */}
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
              {tabKey === 'cafe' ? (
                <Navigation className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              ) : (
                <MapPin className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              )}
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {config.searchDefaults.segment1Label}
                </span>
                {tabKey === 'cafe' ? (
                  <select
                    value={maxDistanceMeters}
                    onChange={(e) => onChangeMaxDistanceMeters(Number(e.target.value))}
                    aria-label="Pilih Jarak Terdekat"
                    className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                  >
                    <option value={25000000}>Terdekat 0 – 5 km+ (Semua Radar)</option>
                    <option value={5000}>Terdekat 0 – 5 km</option>
                    <option value={500}>Radius ≤ 500 m</option>
                    <option value={2000}>Radius ≤ 2 km</option>
                    <option value={15000}>Radius ≤ 15 km</option>
                  </select>
                ) : (
                  <select
                    value={selectedCity}
                    onChange={(e) => onSelectCity(e.target.value)}
                    aria-label="Pilih Kota"
                    className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                  >
                    <option value="Semua Kota">
                      Semua Kota ({config.searchDefaults.segment1Placeholder} &amp; Lainnya)
                    </option>
                    <option value="Yogyakarta">Yogyakarta</option>
                    <option value="Bandung">Bandung</option>
                    <option value="Jakarta">Jakarta</option>
                    <option value="Makassar">Makassar</option>
                    <option value="Medan">Medan</option>
                    <option value="Ubud">Ubud, Bali</option>
                  </select>
                )}
              </div>
            </div>

            <div className="hidden h-8 w-px bg-[#E2E8F0] lg:block" />

            {/* Segment 2: Mood */}
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
              <Sparkles className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {config.searchDefaults.segment2Label}
                </span>
                <input
                  type="text"
                  value={selectedMood}
                  onChange={(e) => onSelectMood(e.target.value)}
                  placeholder={config.searchDefaults.segment2Placeholder}
                  className="w-full bg-transparent text-xs font-bold text-[#0F172A] placeholder:font-semibold placeholder:text-slate-500 focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="hidden h-8 w-px bg-[#E2E8F0] lg:block" />

            {/* Segment 3: Budget */}
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2 hover:bg-slate-50 lg:rounded-full">
              <Wallet className="h-4.5 w-4.5 shrink-0 text-[#4F46E5]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {config.searchDefaults.segment3Label}
                </span>
                <select
                  value={maxBudget}
                  onChange={(e) => onChangeMaxBudget(e.target.value)}
                  aria-label="Pilih Budget"
                  className="tabular-nums w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none sm:text-sm"
                >
                  <option value="">{config.searchDefaults.segment3Placeholder}</option>
                  <option value="50000">≤ Rp 50.000 / orang</option>
                  <option value="100000">≤ Rp 100.000 / orang</option>
                  <option value="200000">≤ Rp 200.000 / orang</option>
                  <option value="1000000">Rp 500rb – Rp 1jt</option>
                </select>
              </div>
            </div>

            {/* Action Pills: Tanya TRAI + Primary Search */}
            <div className="flex items-center gap-2 pt-1 lg:pt-0">
              <button
                type="button"
                onClick={onAskMaiaSearch}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#4F46E5]/30 bg-[#EEF2FF] px-4 py-3 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-100"
                title="Cocokkan input di atas dengan TRAI AI"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Tanya TRAI</span>
              </button>

              <button
                type="button"
                onClick={onSearchClick}
                className="inline-flex flex-1 shrink-0 items-center justify-center gap-2 rounded-full bg-[#4F46E5] px-6 py-3 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 active:scale-[0.98] sm:text-sm lg:flex-none"
              >
                <Search className="h-4 w-4" />
                <span>{config.searchDefaults.buttonLabel}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
