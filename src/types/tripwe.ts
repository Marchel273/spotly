export type DashboardTab = 'liburan' | 'restoran' | 'cafe' | 'maia' | 'monitoring' | 'tentang';
export type PlaceCategory = 'wisata' | 'restoran' | 'cafe';
export type PopularityTier = 'populer' | 'menengah' | 'kurang_populer';
export type MonitoringStatus = 'aktif' | 'ramai' | 'sepi_nyaman' | 'baru_buka' | 'perlu_cek';

export interface PlaceFacilities {
  wifi?: boolean;
  wifi_mbps?: number;
  power_outlets?: boolean;
  outdoor?: boolean;
  open_24h?: boolean;
  kids_area?: boolean;
  group_table?: boolean;
  koi_pond?: boolean;
  halal?: boolean;
  parking?: boolean;
  ac?: boolean;
  sunset_view?: boolean;
  photo_spot?: boolean;
  private_room?: boolean;
  heated_pool?: boolean;
  spa?: boolean;
  scenic_view?: boolean;
}

export interface MenuItemHighlight {
  name: string;
  price?: string;
  category?: string;
}

export interface Place {
  id: string;
  slug: string;
  name: string;
  category: PlaceCategory;
  city: string;
  province: string;
  address: string;
  description: string;
  why_visit?: string[];
  best_for?: string[];
  menu_highlights?: MenuItemHighlight[];
  menu_price_range?: string;
  image_url: string;
  gallery_images?: string[];
  lat: number;
  lng: number;
  rating: number;
  review_count: number;
  price_per_person: number;
  mood_tags: string[];
  facilities: PlaceFacilities;
  is_newly_opened: boolean;
  source_type: 'curated' | 'community_report' | 'ai_discovered';
  status_badge?: string | null;
  opening_hours: string;
  reported_by?: string | null;
  created_at: string;
  distance_meters?: number;
  mood_match_percentage?: number;
  popularity_tier?: PopularityTier;
  popularity_score?: number;
  monitoring_status?: MonitoringStatus;
  last_checked_at?: string;
}

export interface MonitoringSummary {
  total_places: number;
  by_category: {
    wisata: number;
    restoran: number;
    cafe: number;
  };
  by_popularity: {
    populer: number;
    menengah: number;
    kurang_populer: number;
  };
  by_status: Record<MonitoringStatus, number>;
  newly_opened_count: number;
  multi_photo_count: number;
  top_cities: Array<{ city: string; count: number }>;
  last_updated: string;
}

export interface TripMember {
  id: string;
  trip_id: string;
  user_id?: string | null;
  guest_token: string;
  nickname: string;
  avatar_color: string;
  role: 'owner' | 'editor' | 'viewer';
  joined_at: string;
}

export interface TripDay {
  id: string;
  trip_id: string;
  day_number: number;
  day_date: string;
  title: string;
}

export interface ItemVote {
  voter_token: string;
  voter_name: string;
}

export interface ItemComment {
  id: string;
  author_token: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface ItineraryItem {
  id: string;
  trip_id: string;
  trip_day_id: string | null;
  place_id: string | null;
  place_snapshot: Place;
  status: 'wishlist' | 'scheduled';
  position_index: number;
  time_slot: string;
  cost_type: 'individual' | 'shared';
  estimated_cost: number;
  notes: string;
  added_by_nickname: string;
  ai_mood_score: number;
  votes: ItemVote[];
  comments: ItemComment[];
  created_at: string;
}

export interface TripWorkspaceData {
  id: string;
  invite_code: string;
  title: string;
  destination_city: string;
  start_date: string;
  end_date: string;
  members: TripMember[];
  days: TripDay[];
  items: ItineraryItem[];
}

export interface PollOption {
  id: string;
  poll_id: string;
  place_id: string | null;
  label: string;
  city?: string;
  price_per_person?: number;
  image_url?: string;
  added_by: string;
  voters: { voter_token: string; voter_name: string }[];
}

export interface GroupPoll {
  id: string;
  slug: string;
  title: string;
  category: string;
  is_active: boolean;
  options: PollOption[];
}

export type TraiIntent = 'chat' | 'recommend' | 'itinerary_plan' | 'place_detail';

export type TraiChatMode = 'smart' | 'chat_only' | 'recommend';

export interface TraiChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
  mentionedPlaceSlugs?: string[];
}

export interface MaiaExtractedFilters {
  category: 'wisata' | 'restoran' | 'cafe' | 'all';
  city: string | null;
  mood_tags: string[];
  facilities: {
    wifi_required?: boolean;
    power_outlets?: boolean;
    outdoor?: boolean;
    kids_area?: boolean;
    group_size?: number;
  };
  max_budget_per_person: number | null;
  assistant_reply: string;
  intent?: TraiIntent;
  show_recommendations?: boolean;
}

export interface MaiaApiResponse {
  reply: string;
  filters: MaiaExtractedFilters;
  recommendations: Place[];
  powered_by: 'gemini-3.8-flash' | 'gemini-2.5-flash' | 'maia-local-matcher';
  intent?: TraiIntent;
  followUpSuggestions?: string[];
}
