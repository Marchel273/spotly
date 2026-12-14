import fs from 'node:fs';
import path from 'node:path';
import { SEED_PLACES } from '@/data/seedPlaces';
import { slugify } from '@/lib/format';
import { CITY_ANCHORS, haversineDistanceMeters } from '@/lib/geo';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import type {
  MonitoringStatus,
  MonitoringSummary,
  Place,
  PlaceCategory,
  PopularityTier,
} from '@/types/tripwe';

const DATA_DIR = path.join(process.cwd(), '.data');
const CUSTOM_PLACES_PATH = path.join(DATA_DIR, 'custom-places.json');
const PLACE_OVERRIDES_PATH = path.join(DATA_DIR, 'place-overrides.json');
const GENERATED_CATALOG_PATH = path.join(process.cwd(), 'src', 'data', 'placesCatalog.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath: string, data: unknown) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function enrichSeedPlace(p: Place, idx: number): Place {
  const tier: PopularityTier =
    p.popularity_tier ??
    (p.review_count >= 5000
      ? 'populer'
      : p.review_count >= 1200
        ? 'menengah'
        : 'kurang_populer');
  const score =
    p.popularity_score ??
    (tier === 'populer' ? 88 + (idx % 12) : tier === 'menengah' ? 58 + (idx % 18) : 28 + (idx % 15));
  const status: MonitoringStatus =
    p.monitoring_status ??
    (p.is_newly_opened ? 'baru_buka' : tier === 'populer' ? 'ramai' : 'sepi_nyaman');

  return {
    ...p,
    gallery_images:
      p.gallery_images && p.gallery_images.length > 0 ? p.gallery_images : [p.image_url],
    popularity_tier: tier,
    popularity_score: score,
    monitoring_status: status,
    last_checked_at: p.last_checked_at ?? p.created_at,
  };
}

export async function getAllPlacesRaw(): Promise<Place[]> {
  const supabase = await getSupabaseServerClient();
  let dbPlaces: Place[] = [];

  if (supabase) {
    try {
      const { data, error } = await supabase.from('places').select('*').limit(1000);
      if (!error && Array.isArray(data) && data.length > 0) {
        dbPlaces = (data as Place[]).map((p, i) => enrichSeedPlace(p, i));
      }
    } catch {
      // fallback to local catalog
    }
  }

  const generatedCatalog = readJsonSafe<Place[]>(GENERATED_CATALOG_PATH, []);
  const customAdded = readJsonSafe<Place[]>(CUSTOM_PLACES_PATH, []);
  const overrides = readJsonSafe<Record<string, Partial<Place>>>(PLACE_OVERRIDES_PATH, {});

  const map = new Map<string, Place>();

  // Priority: customAdded -> dbPlaces -> SEED_PLACES -> generatedCatalog
  const allSources = [
    ...customAdded,
    ...dbPlaces,
    ...SEED_PLACES.map((p, i) => enrichSeedPlace(p, i)),
    ...generatedCatalog.map((p, i) => enrichSeedPlace(p, i)),
  ];

  for (const item of allSources) {
    const key = item.id || item.slug;
    if (!map.has(key)) {
      const patch = overrides[item.id] ?? {};
      const merged: Place = {
        ...item,
        ...patch,
        gallery_images:
          patch.gallery_images ??
          (item.gallery_images && item.gallery_images.length > 0
            ? item.gallery_images
            : [item.image_url]),
      };
      map.set(key, merged);
    }
  }

  return Array.from(map.values());
}

export interface PlaceQueryFilters {
  category?: PlaceCategory | 'all';
  popularity?: PopularityTier | 'all';
  status?: MonitoringStatus | 'all';
  city?: string;
  mood?: string;
  search?: string;
  maxBudget?: number | null;
  userLat?: number;
  userLng?: number;
  maxDistanceMeters?: number;
  newlyOpened?: boolean;
  wifi?: boolean;
  powerOutlets?: boolean;
  outdoor?: boolean;
  open24h?: boolean;
  kidsArea?: boolean;
  groupTable?: boolean;
  sortBy?: 'distance' | 'rating' | 'popularity_desc' | 'popularity_asc' | 'newest';
  page?: number;
  limit?: number;
}

export async function queryPlaces(filters: PlaceQueryFilters = {}) {
  const all = await getAllPlacesRaw();
  const anchor = CITY_ANCHORS[filters.city || 'Yogyakarta'] ?? CITY_ANCHORS.Yogyakarta;
  const refLat = filters.userLat ?? anchor.lat;
  const refLng = filters.userLng ?? anchor.lng;

  const withDistance = all.map((p) => ({
    ...p,
    distance_meters: haversineDistanceMeters(refLat, refLng, p.lat, p.lng),
  }));

  const filtered = withDistance.filter((p) => {
    if (filters.category && filters.category !== 'all' && p.category !== filters.category) {
      return false;
    }
    if (filters.popularity && filters.popularity !== 'all' && p.popularity_tier !== filters.popularity) {
      return false;
    }
    if (filters.status && filters.status !== 'all' && p.monitoring_status !== filters.status) {
      return false;
    }
    if (
      filters.city &&
      filters.city !== 'Semua Kota' &&
      p.city.toLowerCase() !== filters.city.toLowerCase()
    ) {
      return false;
    }
    if (filters.newlyOpened && !p.is_newly_opened) {
      return false;
    }
    if (
      filters.maxDistanceMeters &&
      filters.maxDistanceMeters < 25000000 &&
      (p.distance_meters ?? 99999999) > filters.maxDistanceMeters
    ) {
      return false;
    }
    if (filters.maxBudget && filters.maxBudget > 0 && p.price_per_person > filters.maxBudget) {
      return false;
    }
    if (filters.wifi && !p.facilities.wifi) return false;
    if (filters.powerOutlets && !p.facilities.power_outlets) return false;
    if (filters.outdoor && !p.facilities.outdoor) return false;
    if (filters.open24h && !p.facilities.open_24h) return false;
    if (filters.kidsArea && !p.facilities.kids_area) return false;
    if (filters.groupTable && !p.facilities.group_table) return false;

    const queryText = (filters.search || filters.mood || '').trim().toLowerCase();
    if (queryText) {
      const hay = `${p.name} ${p.city} ${p.province} ${p.description} ${(p.why_visit || []).join(' ')} ${(p.best_for || []).join(' ')} ${p.mood_tags.join(' ')}`.toLowerCase();
      if (!hay.includes(queryText)) return false;
    }
    return true;
  });

  const sortBy =
    filters.sortBy ?? (filters.category === 'cafe' ? 'distance' : 'popularity_desc');

  filtered.sort((a, b) => {
    if (sortBy === 'distance') {
      return (a.distance_meters ?? 0) - (b.distance_meters ?? 0);
    }
    if (sortBy === 'popularity_asc') {
      return (a.popularity_score ?? 50) - (b.popularity_score ?? 50);
    }
    if (sortBy === 'newest') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortBy === 'rating') {
      return b.rating - a.rating || b.review_count - a.review_count;
    }
    return (b.popularity_score ?? 50) - (a.popularity_score ?? 50) || b.rating - a.rating;
  });

  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.max(1, Math.min(1000, filters.limit ?? 24));
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit);

  return {
    places: paginated,
    total: filtered.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
  };
}

export async function getMonitoringSummary(): Promise<MonitoringSummary> {
  const all = await getAllPlacesRaw();
  const cityCounts = new Map<string, number>();

  const by_status: Record<MonitoringStatus, number> = {
    aktif: 0,
    ramai: 0,
    sepi_nyaman: 0,
    baru_buka: 0,
    perlu_cek: 0,
  };

  let wisata = 0;
  let restoran = 0;
  let cafe = 0;
  let populer = 0;
  let menengah = 0;
  let kurang_populer = 0;
  let newly_opened_count = 0;
  let multi_photo_count = 0;

  for (const p of all) {
    if (p.category === 'wisata') wisata++;
    else if (p.category === 'restoran') restoran++;
    else if (p.category === 'cafe') cafe++;

    if (p.popularity_tier === 'populer') populer++;
    else if (p.popularity_tier === 'kurang_populer') kurang_populer++;
    else menengah++;

    const st = p.monitoring_status ?? 'aktif';
    by_status[st] = (by_status[st] ?? 0) + 1;

    if (p.is_newly_opened) newly_opened_count++;
    if ((p.gallery_images?.length ?? 1) > 1) multi_photo_count++;

    cityCounts.set(p.city, (cityCounts.get(p.city) ?? 0) + 1);
  }

  const top_cities = Array.from(cityCounts.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    total_places: all.length,
    by_category: { wisata, restoran, cafe },
    by_popularity: { populer, menengah, kurang_populer },
    by_status,
    newly_opened_count,
    multi_photo_count,
    top_cities,
    last_updated: new Date().toISOString(),
  };
}

export async function createServerPlace(input: {
  name: string;
  category: PlaceCategory;
  city: string;
  province?: string;
  address?: string;
  description?: string;
  image_url?: string;
  gallery_images?: string[];
  price_per_person?: number;
  mood_tags?: string[];
  facilities?: Place['facilities'];
  opening_hours?: string;
  reported_by?: string;
  popularity_tier?: PopularityTier;
  lat?: number;
  lng?: number;
}): Promise<Place> {
  const anchor = CITY_ANCHORS[input.city] || CITY_ANCHORS.Yogyakarta;
  const lat = input.lat ?? Number((anchor.lat + (Math.random() - 0.5) * 0.015).toFixed(5));
  const lng = input.lng ?? Number((anchor.lng + (Math.random() - 0.5) * 0.015).toFixed(5));
  const mainImage =
    input.image_url?.trim() ||
    (input.category === 'restoran'
      ? '/images/resto-kampung-daun.jpg'
      : input.category === 'wisata'
        ? '/images/wisata-lembang.jpg'
        : '/images/cafe-jogja-wfc.jpg');

  const gallery =
    input.gallery_images && input.gallery_images.length > 0
      ? input.gallery_images
      : [mainImage];

  const newPlace: Place = {
    id: crypto.randomUUID(),
    slug: `${slugify(input.name)}-${Date.now().toString(36)}`,
    name: input.name.trim(),
    category: input.category,
    city: input.city,
    province: input.province || 'Indonesia',
    address: input.address?.trim() || `${input.city}, Indonesia`,
    description:
      input.description?.trim() ||
      `${input.name} baru dilaporkan di ${input.city} dengan suasana nyaman dan fasilitas terverifikasi.`,
    image_url: mainImage,
    gallery_images: gallery,
    lat,
    lng,
    rating: 4.9,
    review_count: 1,
    price_per_person: Math.max(10000, Number(input.price_per_person) || 45000),
    mood_tags: input.mood_tags && input.mood_tags.length > 0 ? input.mood_tags : ['baru', 'estetik'],
    facilities: input.facilities ?? { wifi: true, outdoor: true },
    is_newly_opened: true,
    source_type: 'community_report',
    status_badge: 'Baru Buka',
    opening_hours: input.opening_hours || '08:00 – 22:00 WIB',
    reported_by: input.reported_by || 'Marchelino',
    created_at: new Date().toISOString(),
    popularity_tier: input.popularity_tier ?? 'kurang_populer',
    popularity_score: 35,
    monitoring_status: 'baru_buka',
    last_checked_at: new Date().toISOString(),
  };

  const supabase = await getSupabaseServerClient();
  if (supabase) {
    try {
      await supabase.from('places').insert({
        id: newPlace.id,
        slug: newPlace.slug,
        name: newPlace.name,
        category: newPlace.category,
        city: newPlace.city,
        province: newPlace.province,
        address: newPlace.address,
        description: newPlace.description,
        image_url: newPlace.image_url,
        gallery_images: newPlace.gallery_images,
        lat: newPlace.lat,
        lng: newPlace.lng,
        rating: newPlace.rating,
        review_count: newPlace.review_count,
        price_per_person: newPlace.price_per_person,
        mood_tags: newPlace.mood_tags,
        facilities: newPlace.facilities,
        is_newly_opened: true,
        source_type: 'community_report',
        status_badge: 'Baru Buka',
        opening_hours: newPlace.opening_hours,
        reported_by: newPlace.reported_by,
        popularity_tier: newPlace.popularity_tier,
        popularity_score: newPlace.popularity_score,
        monitoring_status: newPlace.monitoring_status,
        last_checked_at: newPlace.last_checked_at,
      });
    } catch {
      // continue to local disk persistence
    }
  }

  const customAdded = readJsonSafe<Place[]>(CUSTOM_PLACES_PATH, []);
  writeJsonSafe(CUSTOM_PLACES_PATH, [newPlace, ...customAdded]);

  return newPlace;
}

export async function updateServerPlace(
  id: string,
  patch: Partial<
    Pick<
      Place,
      'monitoring_status' | 'popularity_tier' | 'popularity_score' | 'gallery_images' | 'is_newly_opened' | 'status_badge'
    >
  >
): Promise<Place | null> {
  const all = await getAllPlacesRaw();
  const target = all.find((p) => p.id === id || p.slug === id);
  if (!target) return null;

  const updated: Place = {
    ...target,
    ...patch,
    last_checked_at: new Date().toISOString(),
  };

  const supabase = await getSupabaseServerClient();
  if (supabase) {
    try {
      await supabase
        .from('places')
        .update({
          monitoring_status: updated.monitoring_status,
          popularity_tier: updated.popularity_tier,
          popularity_score: updated.popularity_score,
          gallery_images: updated.gallery_images,
          is_newly_opened: updated.is_newly_opened,
          status_badge: updated.status_badge,
          last_checked_at: updated.last_checked_at,
        })
        .eq('id', target.id);
    } catch {
      // fallback
    }
  }

  const customAdded = readJsonSafe<Place[]>(CUSTOM_PLACES_PATH, []);
  const customIdx = customAdded.findIndex((p) => p.id === target.id);
  if (customIdx !== -1) {
    customAdded[customIdx] = updated;
    writeJsonSafe(CUSTOM_PLACES_PATH, customAdded);
  } else {
    const overrides = readJsonSafe<Record<string, Partial<Place>>>(PLACE_OVERRIDES_PATH, {});
    overrides[target.id] = {
      ...(overrides[target.id] ?? {}),
      ...patch,
      last_checked_at: updated.last_checked_at,
    };
    writeJsonSafe(PLACE_OVERRIDES_PATH, overrides);
  }

  return updated;
}
