-- Migration 002: Multi-photo galleries, popularity tiers, and live place monitoring metadata

ALTER TABLE public.places
  ADD COLUMN IF NOT EXISTS gallery_images TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS popularity_tier TEXT NOT NULL DEFAULT 'menengah'
    CHECK (popularity_tier IN ('populer', 'menengah', 'kurang_populer')),
  ADD COLUMN IF NOT EXISTS popularity_score INTEGER NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS monitoring_status TEXT NOT NULL DEFAULT 'aktif'
    CHECK (monitoring_status IN ('aktif', 'ramai', 'sepi_nyaman', 'baru_buka', 'perlu_cek')),
  ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_places_popularity_tier ON public.places (popularity_tier);
CREATE INDEX IF NOT EXISTS idx_places_monitoring_status ON public.places (monitoring_status);

-- Allow updates on places for monitoring status & gallery curation
DROP POLICY IF EXISTS "Public update places" ON public.places;
CREATE POLICY "Public update places" ON public.places FOR UPDATE USING (true) WITH CHECK (true);

-- Refresh PostGIS RPC to include gallery & monitoring fields
DROP FUNCTION IF EXISTS public.get_nearby_places(DOUBLE PRECISION, DOUBLE PRECISION, TEXT, INTEGER, BOOLEAN);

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
  gallery_images TEXT[],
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
  popularity_tier TEXT,
  popularity_score INTEGER,
  monitoring_status TEXT,
  last_checked_at TIMESTAMPTZ,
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
    p.gallery_images,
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
    p.popularity_tier,
    p.popularity_score,
    p.monitoring_status,
    p.last_checked_at,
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
