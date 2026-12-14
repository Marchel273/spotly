-- TripWe Seed Data: Realistic Destinations, Restaurants & Cafes across Indonesia (Sabang – Merauke)

INSERT INTO public.profiles (id, full_name, avatar_url, default_city)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Marchelino', NULL, 'Yogyakarta'),
  ('22222222-2222-4222-8222-222222222222', 'Nadia Putri', NULL, 'Bandung'),
  ('33333333-3333-4333-8333-333333333333', 'Raka Pratama', NULL, 'Jakarta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.places (
  id, slug, name, category, city, province, address, description, image_url,
  location, lat, lng, rating, review_count, price_per_person, mood_tags, facilities,
  is_newly_opened, source_type, status_badge, opening_hours, reported_by
)
VALUES
  -- WISATA (Liburan)
  (
    'a1000001-0000-4000-8000-000000000001',
    'candi-prambanan-heritage-park',
    'Candi Prambanan Heritage Park',
    'wisata',
    'Yogyakarta',
    'DI Yogyakarta',
    'Jl. Raya Solo - Yogyakarta No.16, Sleman',
    'Kompleks candi Hindu terbesar di Indonesia dengan taman asri, spot sunrise terbaik, dan pertunjukan Sendratari Ramayana.',
    '/images/wisata-prambanan.jpg',
    ST_SetSRID(ST_MakePoint(110.4914, -7.7520), 4326)::geography,
    -7.7520, 110.4914, 4.9, 18420, 50000,
    ARRAY['budaya', 'sunrise', 'keluarga', 'ikonik', 'tenang'],
    '{"outdoor": true, "kids_area": true, "parking": true, "photo_spot": true}'::jsonb,
    false, 'curated', 'Terpopuler', '06:30 – 17:00 WIB', NULL
  ),
  (
    'a1000001-0000-4000-8000-000000000002',
    'orchid-forest-cikole-lembang',
    'Orchid Forest Cikole',
    'wisata',
    'Bandung',
    'Jawa Barat',
    'Genteng, Cikole, Lembang, Kabupaten Bandung Barat',
    'Hutan pinus sejuk dengan jembatan gantung kayu estetik, koleksi anggrek langka, dan area piknik keluarga.',
    '/images/wisata-lembang.jpg',
    ST_SetSRID(ST_MakePoint(107.6375, -6.7805), 4326)::geography,
    -6.7805, 107.6375, 4.8, 9240, 45000,
    ARRAY['adem', 'alam', 'tenang', 'keluarga', 'foto'],
    '{"outdoor": true, "kids_area": true, "parking": true, "pine_forest": true}'::jsonb,
    false, 'curated', '98% Mood', '09:00 – 18:00 WIB', NULL
  ),
  (
    'a1000001-0000-4000-8000-000000000003',
    'anjungan-pantai-losari-sunset',
    'Anjungan Pantai Losari',
    'wisata',
    'Makassar',
    'Sulawesi Selatan',
    'Jl. Penghibur, Losari, Kec. Ujung Pandang, Makassar',
    'Ikon tepi laut Makassar dengan panorama matahari terbenam dramatis, Masjid 99 Kubah, dan kuliner pisang epe hangat.',
    '/images/wisata-losari.jpg',
    ST_SetSRID(ST_MakePoint(119.4071, -5.1436), 4326)::geography,
    -5.1436, 119.4071, 4.8, 14110, 25000,
    ARRAY['sunset', 'santai', 'keluarga', 'laut', 'kuliner'],
    '{"outdoor": true, "wheelchair_access": true, "sunset_view": true}'::jsonb,
    false, 'curated', 'Terpopuler', '24 Jam', NULL
  ),
  (
    'a1000001-0000-4000-8000-000000000004',
    'bukit-sibea-bea-danau-toba',
    'Bukit Holbung & Samosir Danau Toba',
    'wisata',
    'Medan',
    'Sumatera Utara',
    'Janji Martahan, Harian, Kab. Samosir (Akses dari Medan)',
    'Perbukitan hijau memukau di tepian Danau Toba dengan udara pegunungan bersih dan dermaga kayu fotogenik.',
    '/images/wisata-toba.jpg',
    ST_SetSRID(ST_MakePoint(98.7161, 2.5364), 4326)::geography,
    2.5364, 98.7161, 4.9, 6420, 35000,
    ARRAY['alam', 'adem', 'tenang', 'healing', 'panorama'],
    '{"outdoor": true, "camping_ground": true, "parking": true}'::jsonb,
    false, 'curated', '97% Mood', '06:00 – 19:00 WIB', NULL
  ),
  (
    'a1000001-0000-4000-8000-000000000005',
    'tegalalang-healing-sanctuary-ubud',
    'Sawah Terasering & Spa Ubud',
    'wisata',
    'Ubud',
    'Bali',
    'Jl. Raya Tegallalang, Gianyar, Bali',
    'Terasering sawah hijau nan damai dipadukan dek santai dan wellness sanctuary untuk liburan tanpa terburu-buru.',
    '/images/wisata-ubud.jpg',
    ST_SetSRID(ST_MakePoint(115.2793, -8.4312), 4326)::geography,
    -8.4312, 115.2793, 4.9, 11890, 95000,
    ARRAY['tenang', 'healing', 'adem', 'estetik', 'sunrise'],
    '{"outdoor": true, "wellness": true, "photo_spot": true}'::jsonb,
    true, 'curated', 'Baru Buka', '07:00 – 18:30 WITA', NULL
  ),
  (
    'a1000001-0000-4000-8000-000000000006',
    'pulau-rubiah-kilometer-nol-sabang',
    'Taman Laut Pulau Rubiah Sabang',
    'wisata',
    'Sabang',
    'Aceh',
    'Iboih, Sukakarya, Kota Sabang, Aceh',
    'Surga snorkeling ujung barat Indonesia dengan terumbu karang jernih dan perahu kaca santai untuk grup.',
    '/images/wisata-losari.jpg',
    ST_SetSRID(ST_MakePoint(95.2572, 5.8819), 4326)::geography,
    5.8819, 95.2572, 4.9, 3190, 85000,
    ARRAY['laut', 'snorkeling', 'tenang', 'healing'],
    '{"outdoor": true, "boat_rental": true}'::jsonb,
    false, 'curated', '96% Mood', '07:30 – 17:30 WIB', NULL
  ),

  -- RESTORAN
  (
    'b2000001-0000-4000-8000-000000000001',
    'bale-bambu-koi-sleman',
    'Bale Bambu & Kolam Koi Sleman',
    'restoran',
    'Yogyakarta',
    'DI Yogyakarta',
    'Jl. Palagan Tentara Pelajar Km 9, Sleman, Yogyakarta',
    'Restoran keluarga berkonsep pendopo bambu di atas kolam koi jernih, menyajikan gurame bakar madu dan minuman rempah.',
    '/images/resto-bambu-jogja.jpg',
    ST_SetSRID(ST_MakePoint(110.3821, -7.7165), 4326)::geography,
    -7.7165, 110.3821, 4.9, 3840, 85000,
    ARRAY['keluarga', 'tenang', 'adem', 'grup', 'nusantara'],
    '{"outdoor": true, "kids_area": true, "koi_pond": true, "group_table": true, "halal": true}'::jsonb,
    false, 'curated', 'Terpopuler', '10:00 – 22:00 WIB', NULL
  ),
  (
    'b2000001-0000-4000-8000-000000000002',
    'kampung-daun-tebing-sunda',
    'Kampung Daun Culture Gallery',
    'restoran',
    'Bandung',
    'Jawa Barat',
    'Jl. Sersan Bajuri Km 4.7, Lembang, Bandung',
    'Saung makan romantis dan hangat di lembah hijau dengan suara gemericik air terjun mini serta nasi liwet autentik.',
    '/images/resto-kampung-daun.jpg',
    ST_SetSRID(ST_MakePoint(107.5969, -6.8091), 4326)::geography,
    -6.8091, 107.5969, 4.8, 7610, 110000,
    ARRAY['adem', 'alam', 'keluarga', 'romantis', 'malam'],
    '{"outdoor": true, "kids_area": true, "group_table": true, "halal": true}'::jsonb,
    false, 'curated', '98% Mood', '10:00 – 23:00 WIB', NULL
  ),
  (
    'b2000001-0000-4000-8000-000000000003',
    'serambi-menteng-heritage',
    'Serambi Menteng Heritage Dining',
    'restoran',
    'Jakarta',
    'DKI Jakarta',
    'Jl. Teuku Umar No.18, Menteng, Jakarta Pusat',
    'Restoran Nusantara kontemporer dengan taman halaman kolonial teduh, ideal untuk makan malam grup dan perayaan hangat.',
    '/images/resto-jakarta-heritage.jpg',
    ST_SetSRID(ST_MakePoint(106.8351, -6.1912), 4326)::geography,
    -6.1912, 106.8351, 4.9, 2910, 175000,
    ARRAY['elegan', 'grup', 'keluarga', 'malam', 'nusantara'],
    '{"outdoor": true, "wifi": true, "private_room": true, "group_table": true}'::jsonb,
    true, 'curated', 'Baru Buka', '11:00 – 22:30 WIB', NULL
  ),
  (
    'b2000001-0000-4000-8000-000000000004',
    'dermaga-ikan-bakar-losari',
    'Dermaga Ikan Bakar Losari',
    'restoran',
    'Makassar',
    'Sulawesi Selatan',
    'Jl. Metro Tanjung Bunga, Makassar',
    'Sajian laut segar langsung dari nelayan Makassar dengan sambal mangga muda dan dek kayu menghadap angin laut.',
    '/images/resto-makassar-seafood.jpg',
    ST_SetSRID(ST_MakePoint(119.3992, -5.1585), 4326)::geography,
    -5.1585, 119.3992, 4.8, 4120, 95000,
    ARRAY['sunset', 'grup', 'keluarga', 'seafood', 'santai'],
    '{"outdoor": true, "group_table": true, "halal": true, "sea_view": true}'::jsonb,
    false, 'curated', '96% Mood', '11:00 – 22:00 WITA', NULL
  ),
  (
    'b2000001-0000-4000-8000-000000000005',
    'halaman-deli-garden-medan',
    'Halaman Deli Garden Kitchen',
    'restoran',
    'Medan',
    'Sumatera Utara',
    'Jl. Cut Mutia No.12, Medan Polonia, Medan',
    'Taman kuliner asri di jantung Medan dengan menu arsik modern, soto Medan premium, dan area bermain anak.',
    '/images/resto-medan-garden.jpg',
    ST_SetSRID(ST_MakePoint(98.6722, 3.5794), 4326)::geography,
    3.5794, 98.6722, 4.8, 1890, 80000,
    ARRAY['keluarga', 'adem', 'grup', 'nusantara'],
    '{"outdoor": true, "kids_area": true, "wifi": true, "group_table": true, "halal": true}'::jsonb,
    true, 'community_report', 'Baru Buka', '10:00 – 22:00 WIB', 'Nadia Putri'
  ),

  -- CAFE RADAR
  (
    'c3000001-0000-4000-8000-000000000001',
    'ruang-seduh-kotabaru-jogja',
    'Ruang Seduh Kotabaru',
    'cafe',
    'Yogyakarta',
    'DI Yogyakarta',
    'Jl. Suroto No.7, Kotabaru, Yogyakarta',
    'Kafe spesialis WFC di kawasan heritage Kotabaru dengan Wi-Fi 200 Mbps, colokan di setiap meja, dan halaman teduh.',
    '/images/cafe-jogja-wfc.jpg',
    ST_SetSRID(ST_MakePoint(110.3752, -7.7865), 4326)::geography,
    -7.7865, 110.3752, 4.9, 1480, 42000,
    ARRAY['wfc', 'tenang', 'adem', 'kopi', 'fokus'],
    '{"wifi": true, "wifi_mbps": 200, "power_outlets": true, "outdoor": true, "open_24h": false, "ac": true}'::jsonb,
    true, 'community_report', 'Baru Buka', '07:00 – 23:00 WIB', 'Marchelino'
  ),
  (
    'c3000001-0000-4000-8000-000000000002',
    'selasar-kopi-prawirotaman',
    'Selasar Kopi Prawirotaman 24H',
    'cafe',
    'Yogyakarta',
    'DI Yogyakarta',
    'Jl. Prawirotaman No.31, Mergangsan, Yogyakarta',
    'Kafe 24 jam favorit remote worker di Jogja dengan manual brew single-origin Gayo, kursi ergonomis, dan meeting pod.',
    '/images/cafe-jakarta-roastery.jpg',
    ST_SetSRID(ST_MakePoint(110.3705, -7.8191), 4326)::geography,
    -7.8191, 110.3705, 4.8, 2150, 38000,
    ARRAY['wfc', 'kopi', 'malam', 'fokus', 'santai'],
    '{"wifi": true, "wifi_mbps": 150, "power_outlets": true, "outdoor": true, "open_24h": true}'::jsonb,
    false, 'curated', 'Terpopuler', 'Buka 24 Jam', NULL
  ),
  (
    'c3000001-0000-4000-8000-000000000003',
    'kaca-pinus-roastery-dago',
    'Kaca Pinus Roastery Dago',
    'cafe',
    'Bandung',
    'Jawa Barat',
    'Jl. Dago Pakar Barat No.9, Bandung',
    'Rumah kaca estetik di antara pohon pinus Dago dengan udara sejuk tanpa AC, colokan melimpah, dan artisan croissant.',
    '/images/cafe-bandung-pine.jpg',
    ST_SetSRID(ST_MakePoint(107.6289, -6.8632), 4326)::geography,
    -6.8632, 107.6289, 4.9, 1730, 55000,
    ARRAY['adem', 'wfc', 'tenang', 'estetik', 'kopi'],
    '{"wifi": true, "wifi_mbps": 120, "power_outlets": true, "outdoor": true, "open_24h": false}'::jsonb,
    true, 'community_report', 'Baru Buka', '07:00 – 22:00 WIB', 'Nadia Putri'
  ),
  (
    'c3000001-0000-4000-8000-000000000004',
    'senopati-atelier-roasters',
    'Senopati Atelier Coffee & Lab',
    'cafe',
    'Jakarta',
    'DKI Jakarta',
    'Jl. Suryo No.24, Kebayoran Baru, Jakarta Selatan',
    'Coffee lab modern dengan akustik tenang untuk deep work, koneksi fiber simetris, dan signature cold brew cascara.',
    '/images/cafe-jakarta-roastery.jpg',
    ST_SetSRID(ST_MakePoint(106.8129, -6.2361), 4326)::geography,
    -6.2361, 106.8129, 4.8, 3290, 68000,
    ARRAY['wfc', 'fokus', 'kopi', 'minimalis'],
    '{"wifi": true, "wifi_mbps": 300, "power_outlets": true, "outdoor": false, "open_24h": true}'::jsonb,
    false, 'curated', '98% Mood', 'Buka 24 Jam', NULL
  ),
  (
    'c3000001-0000-4000-8000-000000000005',
    'beranda-senja-rooftop-makassar',
    'Beranda Senja Rooftop Cafe',
    'cafe',
    'Makassar',
    'Sulawesi Selatan',
    'Jl. Somba Opu No.44, Losari, Makassar',
    'Rooftop cafe semi-outdoor dengan angin laut sore, es kopi susu gula aren toraja, dan colokan di area indoor AC.',
    '/images/cafe-makassar-sunset.jpg',
    ST_SetSRID(ST_MakePoint(119.4084, -5.1408), 4326)::geography,
    -5.1408, 119.4084, 4.8, 940, 40000,
    ARRAY['sunset', 'santai', 'wfc', 'kopi'],
    '{"wifi": true, "wifi_mbps": 100, "power_outlets": true, "outdoor": true, "open_24h": false}'::jsonb,
    true, 'community_report', 'Baru Buka', '09:00 – 23:30 WITA', 'Raka Pratama'
  ),
  (
    'c3000001-0000-4000-8000-000000000006',
    'tropika-atelier-coffee-medan',
    'Tropika Atelier Coffee Medan',
    'cafe',
    'Medan',
    'Sumatera Utara',
    'Jl. Multatuli No.18, Medan Maimun, Medan',
    'Kafe industrial-tropis luas dengan pohon ficus indoor, kopi Arabika Karo, serta area kerja tenang buka hingga larut.',
    '/images/cafe-medan-atelier.jpg',
    ST_SetSRID(ST_MakePoint(98.6815, 3.5751), 4326)::geography,
    3.5751, 98.6815, 4.8, 1120, 45000,
    ARRAY['wfc', 'santai', 'kopi', 'estetik'],
    '{"wifi": true, "wifi_mbps": 140, "power_outlets": true, "outdoor": true, "open_24h": true}'::jsonb,
    false, 'curated', '95% Mood', 'Buka 24 Jam', NULL
  ),
  (
    'c3000001-0000-4000-8000-000000000007',
    'ujung-timur-kopi-merauke',
    'Ujung Timur Kopi & Roastery',
    'cafe',
    'Merauke',
    'Papua Selatan',
    'Jl. Raya Mandala No.88, Merauke',
    'Ruang seduh hangat di ujung timur Nusantara dengan biji kopi pegunungan Papua dan ruang komunitas traveler.',
    '/images/cafe-jogja-wfc.jpg',
    ST_SetSRID(ST_MakePoint(140.4018, -8.4932), 4326)::geography,
    -8.4932, 140.4018, 4.9, 410, 35000,
    ARRAY['santai', 'kopi', 'wfc', 'komunitas'],
    '{"wifi": true, "wifi_mbps": 90, "power_outlets": true, "outdoor": true, "open_24h": false}'::jsonb,
    true, 'community_report', 'Baru Buka', '08:00 – 22:00 WIT', 'Marchelino'
  )
ON CONFLICT (id) DO NOTHING;

-- Default Trip: Trip Jogja 3 Hari (Invite Code: JOGJA26)
INSERT INTO public.trips (id, invite_code, title, destination_city, start_date, end_date, created_by)
VALUES (
  'd4000001-0000-4000-8000-000000000001',
  'JOGJA26',
  'Trip Jogja 3 Hari',
  'Yogyakarta',
  '2026-12-12',
  '2026-12-14',
  '11111111-1111-4111-8111-111111111111'
)
ON CONFLICT (invite_code) DO NOTHING;

INSERT INTO public.trip_members (trip_id, user_id, guest_token, nickname, avatar_color, role)
VALUES
  ('d4000001-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'guest-marchelino', 'Marchelino', '#4F46E5', 'owner'),
  ('d4000001-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'guest-nadia', 'Nadia', '#0EA5E9', 'editor'),
  ('d4000001-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'guest-raka', 'Raka', '#10B981', 'editor')
ON CONFLICT DO NOTHING;

INSERT INTO public.trip_days (id, trip_id, day_number, day_date, title)
VALUES
  ('e5000001-0000-4000-8000-000000000001', 'd4000001-0000-4000-8000-000000000001', 1, '2026-12-12', 'Day 1 • Heritage & Kopi'),
  ('e5000001-0000-4000-8000-000000000002', 'd4000001-0000-4000-8000-000000000001', 2, '2026-12-13', 'Day 2 • Kuliner & Santai'),
  ('e5000001-0000-4000-8000-000000000003', 'd4000001-0000-4000-8000-000000000001', 3, '2026-12-14', 'Day 3 • Sunrise & Oleh-oleh')
ON CONFLICT (trip_id, day_number) DO NOTHING;

-- Group Dinner Voting Poll
INSERT INTO public.group_polls (id, trip_id, slug, title, category, is_active)
VALUES (
  'f6000001-0000-4000-8000-000000000001',
  'd4000001-0000-4000-8000-000000000001',
  'voting-makan-malam-grup',
  'Voting Makan Malam Grup',
  'restoran',
  true
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.poll_options (id, poll_id, place_id, label, added_by)
VALUES
  ('f7000001-0000-4000-8000-000000000001', 'f6000001-0000-4000-8000-000000000001', 'b2000001-0000-4000-8000-000000000001', 'Bale Bambu & Kolam Koi Sleman', 'Marchelino'),
  ('f7000001-0000-4000-8000-000000000002', 'f6000001-0000-4000-8000-000000000001', 'b2000001-0000-4000-8000-000000000002', 'Kampung Daun Culture Gallery', 'Nadia'),
  ('f7000001-0000-4000-8000-000000000003', 'f6000001-0000-4000-8000-000000000001', 'b2000001-0000-4000-8000-000000000003', 'Serambi Menteng Heritage Dining', 'Raka')
ON CONFLICT (id) DO NOTHING;
