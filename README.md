# spotly — Platform Kolaboratif Wisata, Restoran & Cafe Radar Berbasis AI

**spotly** adalah platform web modern untuk menemukan destinasi liburan, restoran keluarga hingga *fine dining*, dan kafe *Work From Cafe* (WFC) di seluruh Indonesia—sekaligus merencanakan perjalanan bareng teman atau keluarga dalam satu ruang kerja (*workspace*) kolaboratif secara *real-time*.

Alih-alih rencana jalan-jalan atau makan malam berakhir hanya menjadi wacana di grup chat karena bingung memilih tempat, mengatur urutan jam, menaksir jarak, dan membagi patungan biaya, **spotly** menyatukan **eksplorasi tempat**, **asisten obrolan TRAI AI**, **voting grup**, **itinerary *drag-and-drop***, **peta rute interaktif**, serta **pemantauan kondisi tempat (*monitoring*)** dalam satu aplikasi.

---

## Mengapa spotly?

- **Semua Kebutuhan Eksplorasi dalam Satu Tempat:** Wisata alam/budaya/keluarga, restoran (bintang 3 sampai 5 lengkap dengan menu), hingga radar kafe terdekat terkurasi dari berbagai kota Indonesia (**Yogyakarta, Bandung, Puncak, Bogor, Jakarta, Malang, Ubud, Semarang, Palembang, Medan**, dan kota lainnya).
- **Dari Obrolan Santai Langsung Jadi Rencana:** Ngobrol dengan **TRAI AI** sesuai *mood*, jumlah rombongan, lokasi, atau *budget*, lalu masukkan tempat pilihannya langsung ke **Itinerary** atau **Voting Grup** dalam 1 klik.
- **Tanpa Wajib Login untuk Teman Sekelompok:** Cukup bagikan tautan *invite* workspace (`/trip/[inviteCode]`), teman bisa masuk memakai **Guest Mode** (cukup isi nama panggilan), melakukan *upvote*, memberi komentar, dan melihat pembaruan jadwal secara langsung.
- **Siap Pakai Online Maupun Lokal:** Tetap berjalan mulus dengan katalog bawaan (**620+ tempat terkurasi** di berbagai kota Indonesia) apabila kredensial Supabase atau Gemini belum dihubungkan, dan langsung aktif dengan sinkronisasi *real-time* saat terhubung.

---

## Fitur Utama

### 1. Tiga Dashboard Eksplorasi Utama (`Liburan`, `Restoran`, `Cafe Radar`)
Setiap tab memiliki hero layar penuh sinematik (**Cinematic Expanding Hero**) dengan antrean kartu pratinjau interaktif, bilah pencarian kapsul (**Lokasi/Jarak • Mood • Budget**), ringkasan fitur, serta kartu tempat lengkap dengan galeri multi-foto.

- **Liburan:**
  - Kurasi destinasi rekreasi, wisata alam, *heritage*, hotel/resor, hingga *hidden gem* keluarga di berbagai daerah Indonesia.
  - Setiap kartu menampilkan rating, jumlah ulasan, alasan *"Kenapa Layak Dikunjungi"*, fasilitas (*Area Outdoor*, *Ramah Anak*, dll.), estimasi biaya per orang, galeri hingga 10+ foto, serta tombol **+ Itinerary**.
- **Restoran:**
  - Kurasi restoran bintang 3–5 dengan foto eksterior/suasana tempat yang jelas dan daftar menu andalan.
  - Dilengkapi **Group Restaurant Voting (`Voting Makan Malam Grup`)**: klik **Lempar ke Voting** untuk memasukkan restoran ke polling dan pantau persentase suara grup secara langsung.
  - Dilengkapi **Pemutar Backsound 1940 Noir Jazz (*One More Drink? • Tom's Jazz Lounge*)** yang khusus muncul untuk menemani suasana memilih restoran.
- **Cafe Radar:**
  - Deteksi kafe dari jarak terdekat hingga terjauh berdasarkan koordinat lokasi (*PostGIS `ST_Distance`* & kalkulasi jarak lokal).
  - Filter cepat kebutuhan WFC: **Wi-Fi Cepat**, **Banyak Colokan**, **Area Outdoor**, dan **Buka 24 Jam**, plus lencana **Baru Buka**.
  - Tombol **Lapor Kafe / Resto Baru** agar pengguna dapat menambahkan tempat baru beserta galeri fotonya ke radar komunitas.

---

### 2. TRAI AI — Asisten Perjalanan & Teman Ngobrol Pintar
**TRAI AI** dirancang agar bisa **mengobrol secara natural** dalam Bahasa Indonesia—bukan sekadar membalas dengan daftar kartu gambar.

- **Percakapan Ringkas & Terstruktur:** Format jawaban langsung ke poin-poin rapi dan berwarna sehingga nyaman dibaca cepat di desktop maupun ponsel.
- **Mode Obrolan Fleksibel:** Bisa diajak curhat mencari ide suasana (*mood*), bertanya tips perjalanan/detail tempat secara teks, menyusun *itinerary* harian, atau langsung mengekstrak filter (**kategori, kota, mood tags, fasilitas Wi-Fi/colokan/outdoor/anak, serta maksimal budget**) untuk mencari tempat yang paling cocok lengkap dengan persentase kecocokan *mood*.
- **Aksi Langsung dari Chat:** Setiap tempat yang direkomendasikan TRAI dilengkapi tombol cepat **+ Itinerary** dan **Lempar ke Voting**, serta chip tindak lanjut agar obrolan terus mengalir.

---

### 3. Collaborative Trip & Itinerary Workspace (`/trip/[inviteCode]`)
Ruang kerja kolaboratif untuk menyusun jadwal perjalanan bersama teman/keluarga tanpa ribet:

- **Top Trip Control Bar:**
  - Edit judul trip & rentang tanggal perjalanan secara langsung.
  - Lihat avatar kolaborator yang sedang aktif.
  - **Invite & Guest Mode:** Salin tautan undangan ke clipboard; teman yang membuka tautan cukup mengetik nama panggilan (tersimpan di `localStorage`) tanpa wajib membuat akun.
  - **Copy to WhatsApp (WA):** Format otomatis seluruh jadwal harian beserta ringkasan biaya per orang menjadi teks bersih yang siap ditempel ke grup WhatsApp.
  - **Shared Budget Summary:** Hitung otomatis estimasi pengeluaran rata-rata per orang secara *live*.
- **Tata Letak 3 Kolom Simetris (Responsif Desktop & Mobile):**
  1. **Wishlist & Voting:** Daftar ide tempat dari anggota grup atau TRAI AI, lengkap dengan skor kecocokan *mood*, catatan singkat, kolom komentar per item, serta tombol **Upvote** yang otomatis mengurutkan suara tertinggi ke paling atas.
  2. **Itinerary *Drag-and-Drop*:** Tab harian (`Day 1`, `Day 2`, `Day 3`, dst.) bertenaga `@dnd-kit/react`—seret tempat dari Wishlist ke hari pilihan, atur ulang urutan aktivitas, sunting slot jam (`08:30 – 10:00`), dan pilih tipe biaya **Individual** atau **Shared** (patungan rata antar peserta trip).
  3. **Peta Rute Interaktif:** Peta OpenStreetMap (`react-leaflet`) dengan pin bernomor (`1`, `2`, `3`, ...) mengikuti urutan aktivitas pada hari yang aktif, garis rute putus-putus (*polyline*), serta estimasi total jarak dan waktu tempuh.

---

### 4. Monitoring Tempat & Radar Komunitas (`Sabang – Merauke`)
Tab **Monitoring** memantau seluruh katalog spot (**620+ tempat terkurasi**, terdiri dari `185` wisata, `232` restoran, dan `191` kafe di katalog utama ditambah data kurasi & laporan komunitas) dari kategori **Populer**, **Favorit Lokal**, hingga **Kurang Populer / *Hidden Gem***:

- Statistik ringkasan jumlah tempat per kategori dan status operasional terkini.
- Filter cepat berdasarkan **Kategori**, **Tingkat Popularitas**, **Status Lapangan** (*Aktif Terpantau*, *Ramai Pengunjung*, *Sepi & Nyaman*, *Baru Buka*, *Perlu Cek Ulang*), pencarian nama/kota, dan pengurutan.
- Pembaruan status kondisi tempat secara langsung serta dukungan laporan tempat baru beserta multi-foto.

---

### 5. Desain Antarmuka Modern & Responsif
- Tampilan desktop layar lebar (*16:9*) hingga mobile (`390px`) dengan kartu bersih bersudut membulat, tipografi jelas (`Plus Jakarta Sans` & `Poppins`, `tabular-nums` untuk harga dan metrik), serta footer navigasi lengkap.
- Transisi perpindahan antar-tab yang halus tanpa jeda layar putih (*dark-to-dark crossfade* pada hero), *skeleton loader* saat memuat data, dan dukungan *scrollbar* bertema di halaman utama.

---

## Tech Stack

- **Framework & Bahasa:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Framer Motion, Lucide React
- **Drag-and-Drop & Peta:** `@dnd-kit/react`, `@dnd-kit/helpers`, Leaflet & `react-leaflet` (OpenStreetMap)
- **Asisten AI:** Google Gemini (`@google/genai`) melalui Next.js Route Handler (`/api/maia-ai`) dengan *Structured Output*
- **Database, Spasial & Realtime:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL + PostGIS (`ST_Distance`), dengan *graceful fallback* ke penyimpanan lokal

---

## Struktur Utama Aplikasi

- `/` — Halaman utama spotly: Hero sinematik, 3 dashboard eksplorasi (`Liburan`, `Restoran`, `Cafe Radar`), tab `Monitoring`, `TRAI AI`, dan `Tentang Kami`.
- `/trip/[inviteCode]` — Workspace itinerary kolaboratif (*Wishlist & Voting*, *Itinerary Drag-and-Drop*, *Interactive Route Map*, dan *Copy to WA*).
- `/api/places`, `/api/places/[id]`, `/api/monitoring`, `/api/polls`, `/api/trips/[inviteCode]`, `/api/maia-ai` — API backend untuk data tempat, monitoring, voting grup, workspace kolaboratif, dan asisten TRAI AI.
- `supabase/migrations/` & `supabase/seed*.sql` — Skema tabel PostgreSQL + PostGIS (`places`, `trips`, `trip_members`, `trip_days`, `itinerary_items`, `item_votes`, `item_comments`, `group_polls`, `poll_options`, `poll_votes`, `ai_mood_logs`), fungsi jarak `get_nearby_places`, serta data awal.

---

## Menjalankan Proyek Secara Lokal

1. **Instalasi dependensi**
   ```bash
   npm install
   ```

2. **Konfigurasi environment (opsional untuk mode *full cloud*)**
   Buat file `.env.local` di root proyek:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   GEMINI_API_KEY=your_google_gemini_api_key
   ```
   > Aplikasi tetap dapat dijalankan langsung tanpa `.env.local` menggunakan data katalog bawaan dan penyimpanan lokal.

3. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser (atau jalankan mode produksi dengan `npm run build && npm run start`).
