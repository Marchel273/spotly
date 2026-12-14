-- TripWe PostgreSQL + PostGIS + Realtime Migration
-- Compatible with Supabase Postgres 15+

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  default_city TEXT DEFAULT 'Yogyakarta',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Places (Wisata, Restoran, Cafe Radar)
CREATE TABLE IF NOT EXISTS public.places (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('wisata', 'restoran', 'cafe')),
  city TEXT NOT NULL,
  province TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.8,
  review_count INTEGER NOT NULL DEFAULT 0,
  price_per_person INTEGER NOT NULL DEFAULT 50000,
  mood_tags TEXT[] NOT NULL DEFAULT '{}',
  facilities JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_newly_opened BOOLEAN NOT NULL DEFAULT false,
  source_type TEXT NOT NULL DEFAULT 'curated' CHECK (source_type IN ('curated', 'community_report', 'ai_discovered')),
  status_badge TEXT,
  opening_hours TEXT DEFAULT '08:00 – 22:00 WIB',
  reported_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_places_location ON public.places USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_places_category ON public.places (category);
CREATE INDEX IF NOT EXISTS idx_places_city ON public.places (city);
CREATE INDEX IF NOT EXISTS idx_places_newly_opened ON public.places (is_newly_opened) WHERE is_newly_opened = true;
CREATE INDEX IF NOT EXISTS idx_places_mood_tags ON public.places USING GIN (mood_tags);

-- Trigger to keep GEOGRAPHY Point synced with lat/lng inserts/updates
CREATE OR REPLACE FUNCTION public.sync_place_location()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
    NEW.location := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_place_location ON public.places;
CREATE TRIGGER trg_sync_place_location
BEFORE INSERT OR UPDATE ON public.places
FOR EACH ROW EXECUTE FUNCTION public.sync_place_location();

-- 3. Trips
CREATE TABLE IF NOT EXISTS public.trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invite_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  destination_city TEXT NOT NULL DEFAULT 'Yogyakarta',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Trip Members (supports authenticated user_id or Guest Mode guest_token)
CREATE TABLE IF NOT EXISTS public.trip_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_token TEXT,
  nickname TEXT NOT NULL,
  avatar_color TEXT DEFAULT '#4F46E5',
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'editor', 'viewer')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_member_identity CHECK (user_id IS NOT NULL OR guest_token IS NOT NULL),
  CONSTRAINT uq_trip_guest UNIQUE (trip_id, guest_token),
  CONSTRAINT uq_trip_user UNIQUE (trip_id, user_id)
);

-- 5. Trip Days
CREATE TABLE IF NOT EXISTS public.trip_days (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  day_date DATE,
  title TEXT NOT NULL,
  CONSTRAINT uq_trip_day_number UNIQUE (trip_id, day_number)
);

-- 6. Itinerary Items (fractional indexing via DOUBLE PRECISION position_index)
CREATE TABLE IF NOT EXISTS public.itinerary_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  trip_day_id UUID REFERENCES public.trip_days(id) ON DELETE SET NULL,
  place_id UUID REFERENCES public.places(id) ON DELETE SET NULL,
  place_snapshot JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'wishlist' CHECK (status IN ('wishlist', 'scheduled')),
  position_index DOUBLE PRECISION NOT NULL DEFAULT 1000.0,
  time_slot TEXT NOT NULL DEFAULT '09:00 – 11:00',
  cost_type TEXT NOT NULL DEFAULT 'individual' CHECK (cost_type IN ('individual', 'shared')),
  estimated_cost INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  added_by_nickname TEXT DEFAULT 'Marchelino',
  ai_mood_score INTEGER DEFAULT 95,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_itinerary_trip_status ON public.itinerary_items (trip_id, status, position_index);

-- 7. Item Votes
CREATE TABLE IF NOT EXISTS public.item_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  itinerary_item_id UUID NOT NULL REFERENCES public.itinerary_items(id) ON DELETE CASCADE,
  voter_token TEXT NOT NULL,
  voter_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_item_voter UNIQUE (itinerary_item_id, voter_token)
);

-- 8. Item Comments
CREATE TABLE IF NOT EXISTS public.item_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  itinerary_item_id UUID NOT NULL REFERENCES public.itinerary_items(id) ON DELETE CASCADE,
  author_token TEXT NOT NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Group Polls (e.g., Voting Makan Malam Grup)
CREATE TABLE IF NOT EXISTS public.group_polls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES public.trips(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'restoran',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Poll Options
CREATE TABLE IF NOT EXISTS public.poll_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_id UUID NOT NULL REFERENCES public.group_polls(id) ON DELETE CASCADE,
  place_id UUID REFERENCES public.places(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  place_snapshot JSONB,
  added_by TEXT DEFAULT 'Marchelino',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Poll Votes
CREATE TABLE IF NOT EXISTS public.poll_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_id UUID NOT NULL REFERENCES public.group_polls(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  voter_token TEXT NOT NULL,
  voter_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_poll_option_voter UNIQUE (poll_id, option_id, voter_token)
);

-- 12. MaiA AI Mood Logs
CREATE TABLE IF NOT EXISTS public.ai_mood_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL,
  dashboard_context TEXT DEFAULT 'liburan',
  prompt TEXT NOT NULL,
  extracted_filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  matched_place_ids UUID[] NOT NULL DEFAULT '{}',
  assistant_reply TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Spatial RPC: Sort nearby places accurately from nearest (250 m) to farthest across Indonesia
CREATE OR REPLACE FUNCTION public.get_nearby_places(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  place_category TEXT DEFAULT NULL,
  max_distance_meters INTEGER DEFAULT 50000,
  only_newly_opened BOOLEAN DEFAULT false
)
RETURNS TABLE (
  id UUID,
  slug TEXT,
  name TEXT,
  category TEXT,
  city TEXT,
  province TEXT,
  address TEXT,
  description TEXT,
  image_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  rating NUMERIC(2,1),
  review_count INTEGER,
  price_per_person INTEGER,
  mood_tags TEXT[],
  facilities JSONB,
  is_newly_opened BOOLEAN,
  source_type TEXT,
  status_badge TEXT,
  opening_hours TEXT,
  reported_by TEXT,
  created_at TIMESTAMPTZ,
  distance_meters DOUBLE PRECISION
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    p.id,
    p.slug,
    p.name,
    p.category,
    p.city,
    p.province,
    p.address,
    p.description,
    p.image_url,
    p.lat,
    p.lng,
    p.rating,
    p.review_count,
    p.price_per_person,
    p.mood_tags,
    p.facilities,
    p.is_newly_opened,
    p.source_type,
    p.status_badge,
    p.opening_hours,
    p.reported_by,
    p.created_at,
    ST_Distance(
      p.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
    ) AS distance_meters
  FROM public.places p
  WHERE
    (place_category IS NULL OR place_category = 'all' OR p.category = place_category)
    AND (NOT only_newly_opened OR p.is_newly_opened = true)
    AND ST_DWithin(
      p.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      max_distance_meters
    )
  ORDER BY distance_meters ASC;
$$;

-- Enable Row Level Security with collaborative workspace policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_mood_logs ENABLE ROW LEVEL SECURITY;

-- Public collaborative access policies (supports Guest Mode + invite links)
CREATE POLICY "Public read places" ON public.places FOR SELECT USING (true);
CREATE POLICY "Public insert places" ON public.places FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read profiles" ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Collaborative read trips" ON public.trips FOR SELECT USING (true);
CREATE POLICY "Collaborative write trips" ON public.trips FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Collaborative trip_members" ON public.trip_members FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative trip_days" ON public.trip_days FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative itinerary_items" ON public.itinerary_items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative item_votes" ON public.item_votes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative item_comments" ON public.item_comments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative group_polls" ON public.group_polls FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative poll_options" ON public.poll_options FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative poll_votes" ON public.poll_votes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Collaborative ai_mood_logs" ON public.ai_mood_logs FOR ALL USING (true) WITH CHECK (true);

-- Enable Realtime on collaborative tables & newly-opened community radar
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.places;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.itinerary_items;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.item_votes;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.item_comments;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.poll_options;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.poll_votes;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
