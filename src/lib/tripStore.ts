import { DEFAULT_GROUP_POLL, DEFAULT_TRIP_WORKSPACE } from '@/data/seedPlaces';
import { CITY_ANCHORS } from '@/lib/geo';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  GroupPoll,
  ItineraryItem,
  MonitoringStatus,
  MonitoringSummary,
  Place,
  PlaceCategory,
  PopularityTier,
  TripWorkspaceData,
} from '@/types/tripwe';

const SAVED_STORAGE_KEY = 'tripwe_saved_ids_v1';
const ACTIVE_INVITE_KEY = 'tripwe_active_invite_code';
const GUEST_NICKNAME_KEY = 'tripwe_guest_nickname';
const GUEST_TOKEN_KEY = 'tripwe_guest_token';
const CHANNEL_NAME = 'tripwe_realtime_fallback';

function broadcastSync(topic: string, payload?: unknown) {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ topic, payload, ts: Date.now() });
    ch.close();
  } catch {
    // ignore
  }
}

export function subscribeFallbackBroadcast(onMessage: (topic: string, payload?: unknown) => void) {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return () => {};
  }
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.onmessage = (event) => {
    if (event?.data?.topic) {
      onMessage(event.data.topic, event.data.payload);
    }
  };
  return () => ch.close();
}

export function getOrCreateGuestIdentity(): { token: string; nickname: string } {
  if (typeof window === 'undefined') {
    return { token: 'guest-marchelino', nickname: 'Marchelino' };
  }
  let token = localStorage.getItem(GUEST_TOKEN_KEY);
  if (!token) {
    token = `guest-${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
  const nickname = localStorage.getItem(GUEST_NICKNAME_KEY) || 'Marchelino';
  return { token, nickname };
}

export function setGuestNickname(nickname: string): { token: string; nickname: string } {
  const clean = nickname.trim() || 'Traveler';
  if (typeof window !== 'undefined') {
    localStorage.setItem(GUEST_NICKNAME_KEY, clean);
    if (!localStorage.getItem(GUEST_TOKEN_KEY)) {
      localStorage.setItem(GUEST_TOKEN_KEY, `guest-${Math.random().toString(36).slice(2, 9)}`);
    }
  }
  return getOrCreateGuestIdentity();
}

export function getActiveInviteCode(): string {
  if (typeof window === 'undefined') return 'JOGJA26';
  return localStorage.getItem(ACTIVE_INVITE_KEY) || 'JOGJA26';
}

export function setActiveInviteCode(code: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(ACTIVE_INVITE_KEY, code.toUpperCase());
  }
}

// ================= PLACES + BACKEND API =================

export interface FetchPlacesResponse {
  places: Place[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary?: MonitoringSummary;
}

export async function fetchPlacesQuery(options?: {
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
}): Promise<FetchPlacesResponse> {
  const anchor = CITY_ANCHORS[options?.city || 'Yogyakarta'] ?? CITY_ANCHORS.Yogyakarta;
  const params = new URLSearchParams();
  if (options?.category) params.set('category', options.category);
  if (options?.popularity) params.set('popularity', options.popularity);
  if (options?.status) params.set('status', options.status);
  if (options?.city && options.city !== 'Semua Kota') params.set('city', options.city);
  if (options?.mood) params.set('mood', options.mood);
  if (options?.search) params.set('search', options.search);
  if (options?.maxBudget) params.set('maxBudget', String(options.maxBudget));
  params.set('userLat', String(options?.userLat ?? anchor.lat));
  params.set('userLng', String(options?.userLng ?? anchor.lng));
  if (options?.maxDistanceMeters) params.set('maxDistanceMeters', String(options.maxDistanceMeters));
  if (options?.newlyOpened) params.set('newlyOpened', 'true');
  if (options?.wifi) params.set('wifi', 'true');
  if (options?.powerOutlets) params.set('powerOutlets', 'true');
  if (options?.outdoor) params.set('outdoor', 'true');
  if (options?.open24h) params.set('open24h', 'true');
  if (options?.kidsArea) params.set('kidsArea', 'true');
  if (options?.groupTable) params.set('groupTable', 'true');
  if (options?.sortBy) params.set('sortBy', options.sortBy);
  params.set('page', String(options?.page ?? 1));
  params.set('limit', String(options?.limit ?? 24));

  const res = await fetch(`/api/places?${params.toString()}`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Gagal memuat daftar tempat dari backend.');
  }
  return (await res.json()) as FetchPlacesResponse;
}

export async function fetchPlaces(options?: {
  category?: PlaceCategory | 'all';
  userLat?: number;
  userLng?: number;
  maxDistanceMeters?: number;
  onlyNewlyOpened?: boolean;
  limit?: number;
}): Promise<Place[]> {
  const data = await fetchPlacesQuery({
    category: options?.category ?? 'all',
    userLat: options?.userLat,
    userLng: options?.userLng,
    maxDistanceMeters: options?.maxDistanceMeters,
    newlyOpened: options?.onlyNewlyOpened,
    limit: options?.limit ?? 600,
  });
  return data.places;
}

export async function fetchMonitoringData(): Promise<{
  summary: MonitoringSummary;
  recent_spots: Place[];
}> {
  const res = await fetch('/api/monitoring', { cache: 'no-store' });
  if (!res.ok) throw new Error('Gagal memuat ringkasan monitoring.');
  return (await res.json()) as { summary: MonitoringSummary; recent_spots: Place[] };
}

export async function updatePlaceMonitoring(
  id: string,
  patch: {
    monitoring_status?: MonitoringStatus;
    popularity_tier?: PopularityTier;
    add_gallery_image?: string;
    is_newly_opened?: boolean;
  }
): Promise<Place | null> {
  const res = await fetch(`/api/places/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { place: Place };
  broadcastSync('places_updated', data.place);
  return data.place;
}

export async function reportNewPlace(input: {
  name: string;
  category: PlaceCategory;
  city: string;
  province: string;
  address: string;
  description: string;
  image_url: string;
  price_per_person: number;
  mood_tags: string[];
  facilities: Place['facilities'];
  opening_hours: string;
  reported_by: string;
  lat?: number;
  lng?: number;
}): Promise<Place> {
  const res = await fetch('/api/places', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Gagal menerbitkan laporan tempat baru.');
  const data = (await res.json()) as { place: Place };
  broadcastSync('places_updated', data.place);
  return data.place;
}

// ================= SAVED WISHLIST HEARTS =================

export function loadSavedPlaceIds(): string[] {
  if (typeof window === 'undefined') return ['a1000001-0000-4000-8000-000000000001'];
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return ['a1000001-0000-4000-8000-000000000001', 'c3000001-0000-4000-8000-000000000001'];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export function toggleSavedPlaceId(placeId: string): string[] {
  const current = loadSavedPlaceIds();
  const next = current.includes(placeId)
    ? current.filter((id) => id !== placeId)
    : [...current, placeId];
  if (typeof window !== 'undefined') {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    broadcastSync('saved_updated', next);
  }
  return next;
}

// ================= GROUP RESTAURANT POLL =================

export async function fetchGroupPoll(): Promise<GroupPoll> {
  try {
    const res = await fetch('/api/polls', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { poll: GroupPoll };
      return data.poll;
    }
  } catch {
    // fallback
  }
  return DEFAULT_GROUP_POLL;
}

export async function addPlaceToGroupPoll(place: Place, addedBy: string): Promise<GroupPoll> {
  const res = await fetch('/api/polls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'add_option', place, addedBy }),
  });
  const data = (await res.json()) as { poll: GroupPoll };
  broadcastSync('poll_updated', data.poll);
  return data.poll;
}

export async function togglePollVote(optionId: string): Promise<GroupPoll> {
  const identity = getOrCreateGuestIdentity();
  const res = await fetch('/api/polls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'toggle_vote',
      optionId,
      voterToken: identity.token,
      voterName: identity.nickname,
    }),
  });
  const data = (await res.json()) as { poll: GroupPoll };
  broadcastSync('poll_updated', data.poll);
  return data.poll;
}

// ================= COLLABORATIVE TRIP WORKSPACE =================

export async function createOrLoadTripWorkspace(
  inviteCodeRaw: string,
  createInput?: {
    title?: string;
    destination_city?: string;
    start_date?: string;
    end_date?: string;
  }
): Promise<TripWorkspaceData> {
  const inviteCode = (inviteCodeRaw || 'JOGJA26').toUpperCase();
  const identity = getOrCreateGuestIdentity();

  try {
    if (createInput) {
      const res = await fetch(`/api/trips/${encodeURIComponent(inviteCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_trip',
          ...createInput,
          nickname: identity.nickname,
          guest_token: identity.token,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { trip: TripWorkspaceData };
        return data.trip;
      }
    } else {
      const res = await fetch(`/api/trips/${encodeURIComponent(inviteCode)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as { trip: TripWorkspaceData };
        return data.trip;
      }
    }
  } catch {
    // fallback
  }

  return DEFAULT_TRIP_WORKSPACE;
}

export async function addPlaceToTripWishlist(
  place: Place,
  inviteCode?: string
): Promise<{ inviteCode: string; trip: TripWorkspaceData }> {
  const code = (inviteCode || getActiveInviteCode() || 'JOGJA26').toUpperCase();
  const identity = getOrCreateGuestIdentity();
  const res = await fetch(`/api/trips/${encodeURIComponent(code)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'add_place',
      place,
      nickname: identity.nickname,
      guest_token: identity.token,
    }),
  });
  const data = (await res.json()) as { trip: TripWorkspaceData };
  broadcastSync(`trip_updated_${code}`, data.trip);
  return { inviteCode: code, trip: data.trip };
}

export async function updateTripDetails(
  trip: TripWorkspaceData,
  patch: Partial<Pick<TripWorkspaceData, 'title' | 'start_date' | 'end_date' | 'destination_city'>>
): Promise<TripWorkspaceData> {
  const res = await fetch(`/api/trips/${encodeURIComponent(trip.invite_code)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = (await res.json()) as { trip: TripWorkspaceData };
  broadcastSync(`trip_updated_${trip.invite_code.toUpperCase()}`, data.trip);
  return data.trip;
}

export async function joinTripAsGuest(
  trip: TripWorkspaceData,
  nickname: string
): Promise<TripWorkspaceData> {
  const identity = setGuestNickname(nickname);
  const res = await fetch(`/api/trips/${encodeURIComponent(trip.invite_code)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'join_guest',
      nickname: identity.nickname,
      guest_token: identity.token,
    }),
  });
  const data = (await res.json()) as { trip: TripWorkspaceData };
  broadcastSync(`trip_updated_${trip.invite_code.toUpperCase()}`, data.trip);
  return data.trip;
}

export async function persistTripItems(
  trip: TripWorkspaceData,
  nextItems: ItineraryItem[]
): Promise<TripWorkspaceData> {
  const res = await fetch(`/api/trips/${encodeURIComponent(trip.invite_code)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: nextItems }),
  });
  const data = (await res.json()) as { trip: TripWorkspaceData };
  broadcastSync(`trip_updated_${trip.invite_code.toUpperCase()}`, data.trip);

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    try {
      for (const item of nextItems) {
        await supabase
          .from('itinerary_items')
          .update({
            trip_day_id: item.trip_day_id,
            status: item.status,
            position_index: item.position_index,
            time_slot: item.time_slot,
            cost_type: item.cost_type,
            estimated_cost: item.estimated_cost,
            notes: item.notes,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.id);
      }
    } catch {
      // ignore
    }
  }

  return data.trip;
}

export async function toggleItemVote(
  trip: TripWorkspaceData,
  itemId: string
): Promise<TripWorkspaceData> {
  const identity = getOrCreateGuestIdentity();
  const res = await fetch(`/api/trips/${encodeURIComponent(trip.invite_code)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'toggle_vote',
      itemId,
      nickname: identity.nickname,
      guest_token: identity.token,
    }),
  });
  const data = (await res.json()) as { trip: TripWorkspaceData };
  broadcastSync(`trip_updated_${trip.invite_code.toUpperCase()}`, data.trip);
  return data.trip;
}

export async function addItemComment(
  trip: TripWorkspaceData,
  itemId: string,
  body: string
): Promise<TripWorkspaceData> {
  const clean = body.trim();
  if (!clean) return trip;
  const identity = getOrCreateGuestIdentity();
  const res = await fetch(`/api/trips/${encodeURIComponent(trip.invite_code)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'add_comment',
      itemId,
      commentBody: clean,
      nickname: identity.nickname,
      guest_token: identity.token,
    }),
  });
  const data = (await res.json()) as { trip: TripWorkspaceData };
  broadcastSync(`trip_updated_${trip.invite_code.toUpperCase()}`, data.trip);
  return data.trip;
}
