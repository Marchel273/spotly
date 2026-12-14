import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HEADERS = {
  'User-Agent': 'TripWeCatalogBuilder/1.2 (https://tripwe.local; contact@tripwe.local)',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CITY_MAP = [
  { match: ['yogyakarta', 'jogja', 'sleman', 'bantul', 'kalasan', 'kotabaru', 'prawirotaman', 'malioboro', 'prambanan', 'borobudur', 'kaliurang', 'pakem', 'gunungkidul', 'kulon progo', 'taman sari', 'parangtritis', 'soragan', 'obelix', 'ugm', 'nggeneng', 'wijilan', 'harjo geno', 'pak pele', 'sagan', 'kadipiro', 'koeta gadjah'], city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 },
  { match: ['jakarta', 'menteng', 'senopati', 'kemang', 'kota tua', 'cikini', 'kelapa gading', 'pik', 'blok m', 'tebet', 'sudirman', 'kuningan', 'ancol', 'pluit', 'gambir', 'glodok', 'sabang', 'thamrin', 'fatmawati', 'senayan', 'kebayoran', 'batavia', 'monas', 'benhil', 'bundaran hi', 'pacific place', 'taman mini'], city: 'Jakarta', province: 'DKI Jakarta', lat: -6.2088, lng: 106.8456 },
  { match: ['bandung', 'lembang', 'dago', 'braga', 'ciwidey', 'kawah putih', 'sukabumi', 'bogor', 'puncak', 'garut', 'pangandaran', 'cirebon', 'ciamis', 'bekasi', 'depok', 'tangerang', 'alun-alun bogor', 'sumedang', 'tasikmalaya', 'kota wisata', 'bober', 'paberik aroma', 'cisangkuy', 'dakken', 'kopi ireng', 'cigamea', 'cigentis', 'curug nangka', 'curuk nangka', 'cimahi', 'jatiluhur', 'pamijahan', 'cylamaya', 'cilamaya'], city: 'Bandung', province: 'Jawa Barat', lat: -6.9175, lng: 107.6191 },
  { match: ['semarang', 'solo', 'surakarta', 'dieng', 'magelang', 'karimun', 'ungaran', 'salatiga', 'purwokerto', 'tegal', 'pekalongan', 'kudus', 'jepara', 'klaten', 'boyolali', 'dusun semilir', 'lawang sewu', 'kota lama', 'lasem', 'tekodeko', 'redsoul', 'wonogiri', 'kebumen', 'baturaden', 'baturraden', 'pemalang', 'bandengan'], city: 'Semarang', province: 'Jawa Tengah', lat: -6.9667, lng: 110.4167 },
  { match: ['surabaya', 'malang', 'batu', 'bromo', 'ijen', 'banyuwangi', 'pacitan', 'jombang', 'kediri', 'mojokerto', 'pasuruan', 'probolinggo', 'ngawi', 'kajoetangan', 'madura', 'trenggalek', 'tumpak sewu', 'tuban', 'lamongan', 'pujon', 'mojoagung', 'jagir', 'golekan', 'kotask', 'volendam', 'nowhere cafe', 'tuin cafe', 'karangploso', 'wonosalam', 'klayar', 'popoh', 'bawean', 'magetan', 'dolo'], city: 'Malang', province: 'Jawa Timur', lat: -7.9666, lng: 112.6326 },
  { match: ['bali', 'ubud', 'seminyak', 'canggu', 'kuta', 'sanur', 'denpasar', 'nusa penida', 'uluwatu', 'tanah lot', 'jatiluwih', 'kintamani', 'batur', 'bedugul', 'jimbaran', 'gianyar', 'tabanan', 'buleleng', 'karangasem', 'singaraja', 'umalas', 'bebek bengil', 'hanoman', 'tegallalang', 'pandawa', 'karma kandara', 'pupuan', 'copenhagen', 'puri rai'], city: 'Ubud', province: 'Bali', lat: -8.5069, lng: 115.2625 },
  { match: ['lombok', 'gili', 'mataram', 'senggigi', 'rinjani', 'mandalika', 'tanjung aan', 'merese', 'benang kelambu', 'mangku sakti', 'trawangan', 'meno'], city: 'Lombok', province: 'Nusa Tenggara Barat', lat: -8.5833, lng: 116.1167 },
  { match: ['komodo', 'labuan bajo', 'flores', 'kelimutu', 'sumba', 'kupang', 'alor', 'padar', 'wetar', 'kangge', 'gili lawa'], city: 'Labuan Bajo', province: 'Nusa Tenggara Timur', lat: -8.4964, lng: 119.8877 },
  { match: ['medan', 'toba', 'samosir', 'berastagi', 'simalungun', 'aek nauli', 'sipiso', 'parapat', 'siantar', 'binjai', 'tip top', 'ucok durian', 'bukit lawang', 'sidamanik', 'sibolangit', 'bakkara', 'gibeon', 'cadika', 'dua warna', 'kafka cafe'], city: 'Medan', province: 'Sumatera Utara', lat: 3.5952, lng: 98.6722 },
  { match: ['padang', 'bukittinggi', 'sumatera barat', 'sumbar', 'alahan panjang', 'lintau', 'sianok', 'jam gadang', 'pato', 'singkarak', 'maninjau', 'payakumbuh', 'solok', 'batusangkar', 'puncak gagoan', 'aua sarumpun', 'sirukam', 'runciang', 'minang', 'coffeenary', 'silungkang', 'aie badarun', 'mutiara dewi', 'lembah anai', 'gam', 'agam', 'tarusan'], city: 'Padang', province: 'Sumatera Barat', lat: -0.9471, lng: 100.4172 },
  { match: ['palembang', 'jambi', 'lampung', 'bangka', 'belitung', 'belitong', 'aceh', 'sabang', 'banda aceh', 'bengkulu', 'riau', 'pekanbaru', 'batam', 'bintan', 'sungailiat', 'pangkalpinang', 'pangkal pinang', 'way kambas', 'kong djie', 'ngupiday', 'ilir', 'jakabaring', 'tung tau', 'mentok', 'sengeti', 'kerinci', 'merangin', 'lasikin', 'lut tawar', 'sadar', 'kamang', 'rejang', 'sipin', 'maras', 'pasir padi', 'caramel coffee'], city: 'Palembang', province: 'Sumatera Selatan', lat: -2.9761, lng: 104.7754 },
  { match: ['makassar', 'losari', 'toraja', 'bulukumba', 'bira', 'maros', 'manado', 'bunaken', 'wakatobi', 'kendari', 'palu', 'gorontalo', 'minahasa', 'kolaka', 'bittuang', 'tondano', 'toli-toli', 'tambing', 'mandra'], city: 'Makassar', province: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327 },
  { match: ['kalimantan', 'banjarmasin', 'balikpapan', 'samarinda', 'palangka raya', 'pontianak', 'derawan', 'berau', 'bincau', 'banjarbaru', 'tarakan', 'sanggau', 'singkawang', 'kandangan', 'loksado', 'kuin', 'sentarum', 'sampit'], city: 'Balikpapan', province: 'Kalimantan Timur', lat: -1.2379, lng: 116.8529 },
  { match: ['papua', 'raja ampat', 'sorong', 'jayapura', 'sentani', 'merauke', 'manokwari', 'wamena', 'biak', 'timika', 'arfak', 'emfote', 'anggi'], city: 'Raja Ampat', province: 'Papua Barat Daya', lat: -0.2333, lng: 130.5167 },
];

function inferCity(name, rawFiles, sourceCat) {
  const hay = `${name} ${rawFiles.join(' ')} ${sourceCat}`.toLowerCase();
  for (const entry of CITY_MAP) {
    if (
      entry.match.some((m) => {
        const escaped = m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(hay);
      })
    ) {
      return entry;
    }
  }
  return { city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 };
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 52);
}

async function commonsApi(params) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({ format: 'json', origin: '*', ...params });
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status === 429) {
      await sleep(1600 * (attempt + 1));
      continue;
    }
    const text = await res.text();
    if (text.startsWith('You are making too many')) {
      await sleep(1800 * (attempt + 1));
      continue;
    }
    return JSON.parse(text);
  }
  throw new Error('Rate limited');
}

async function fetchImageInfoBatch(titles) {
  const results = new Map();
  for (let i = 0; i < titles.length; i += 40) {
    const chunk = titles.slice(i, i + 40);
    const data = await commonsApi({
      action: 'query',
      titles: chunk.join('|'),
      prop: 'imageinfo|coordinates',
      iiprop: 'url|size|mime',
      iiurlwidth: '640',
    });
    await sleep(180);
    const pages = Object.values(data.query?.pages || {});
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const thumbUrl = info.thumburl || info.url;
      if (!thumbUrl) continue;
      const coords = page.coordinates?.[0];
      results.set(page.title, {
        thumbUrl,
        width: info.thumbwidth || info.width || 640,
        height: info.thumbheight || info.height || 480,
        lat: coords?.lat ?? null,
        lng: coords?.lon ?? null,
      });
    }
  }
  return results;
}

async function downloadImage(url, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 2500) {
    return true;
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: HEADERS });
      if (res.status === 429) {
        await sleep(1800 * (attempt + 1));
        continue;
      }
      if (!res.ok) return false;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2500) return false;
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
      return true;
    } catch {
      await sleep(500);
    }
  }
  return false;
}

async function run() {
  const cleanRaw = JSON.parse(fs.readFileSync('scripts/clean-indonesia-raw.json', 'utf8'));

  // Prioritize multi-photo venues first and take up to 112 candidates per category (in case any URL fails)
  const selected = {
    wisata: [...cleanRaw.wisata].sort((a, b) => b.files.length - a.files.length || a.name.localeCompare(b.name)).slice(0, 114),
    restoran: [...cleanRaw.restoran].sort((a, b) => b.files.length - a.files.length || a.name.localeCompare(b.name)).slice(0, 114),
    cafe: [...cleanRaw.cafe].sort((a, b) => b.files.length - a.files.length || a.name.localeCompare(b.name)).slice(0, 114),
  };

  for (const catKey of ['wisata', 'restoran', 'cafe']) {
    for (const v of selected[catKey]) {
      v.files = v.files.slice(0, 4);
    }
  }

  const allFileTitles = Array.from(
    new Set([
      ...selected.wisata.flatMap((v) => v.files),
      ...selected.restoran.flatMap((v) => v.files),
      ...selected.cafe.flatMap((v) => v.files),
    ])
  );
  console.log(`Fetching imageinfo for ${allFileTitles.length} strictly curated Indonesian files...`);
  const imageInfoMap = await fetchImageInfoBatch(allFileTitles);
  console.log(`Resolved ${imageInfoMap.size} image URLs.`);

  const catalog = [];
  const keepPaths = new Set();
  const hashSeed = (str) => crypto.createHash('md5').update(str).digest().readUInt32BE(0);

  for (const catKey of ['wisata', 'restoran', 'cafe']) {
    const candidates = selected[catKey];
    const itemsForCat = [];

    for (const venue of candidates) {
      if (itemsForCat.length >= 108) break;
      const slugBase = `${slugify(venue.name)}-${hashSeed(venue.name).toString(36).slice(0, 4)}`;
      const localGallery = [];
      let realLat = null;
      let realLng = null;

      let fileIdx = 0;
      for (const fileTitle of venue.files) {
        const info = imageInfoMap.get(fileTitle);
        if (!info) continue;
        if (info.lat != null && info.lng != null && realLat == null) {
          realLat = info.lat;
          realLng = info.lng;
        }
        fileIdx++;
        const destRel = `/images/catalog/${catKey}/${slugBase}-${fileIdx}.jpg`;
        const destAbs = path.join(process.cwd(), 'public', destRel);
        const alreadyCached = fs.existsSync(destAbs) && fs.statSync(destAbs).size > 2500;
        const ok = alreadyCached ? true : await downloadImage(info.thumbUrl, destAbs);
        if (!alreadyCached) await sleep(90);
        if (ok) {
          localGallery.push(destRel);
          keepPaths.add(path.resolve(destAbs));
        }
      }

      if (localGallery.length === 0) continue;

      const geo = inferCity(venue.name, venue.files, venue.sourceCat || '');
      const idx = itemsForCat.length + 1;
      const h = hashSeed(venue.name + catKey);

      // Even 36/36/36 distribution per category: Populer -> Favorit Lokal -> Kurang Populer (Hidden Gem)
      let popularity_tier = 'menengah';
      let popularity_score = 55 + (h % 23);
      let review_count = 320 + (h % 2400);

      if (idx <= 36) {
        popularity_tier = 'populer';
        popularity_score = 80 + (h % 20);
        review_count = 3200 + (h % 14000);
      } else if (idx > 72) {
        popularity_tier = 'kurang_populer';
        popularity_score = 15 + (h % 29);
        review_count = 18 + (h % 140);
      }

      const statuses =
        popularity_tier === 'populer'
          ? ['ramai', 'aktif']
          : popularity_tier === 'kurang_populer'
            ? ['sepi_nyaman', 'baru_buka', 'perlu_cek']
            : ['aktif', 'sepi_nyaman', 'baru_buka'];
      const monitoring_status = statuses[h % statuses.length];
      const is_newly_opened = monitoring_status === 'baru_buka' || h % 7 === 0;

      const latJitter = ((h % 1000) / 1000 - 0.5) * 0.05;
      const lngJitter = (((h >> 10) % 1000) / 1000 - 0.5) * 0.05;
      const lat = realLat ?? Number((geo.lat + latJitter).toFixed(5));
      const lng = realLng ?? Number((geo.lng + lngJitter).toFixed(5));

      const price =
        catKey === 'cafe'
          ? 25000 + (h % 6) * 8000
          : catKey === 'restoran'
            ? 45000 + (h % 8) * 15000
            : 20000 + (h % 9) * 15000;

      const moodPool =
        catKey === 'cafe'
          ? ['wfc', 'tenang', 'kopi', 'adem', 'fokus', 'estetik', 'santai']
          : catKey === 'restoran'
            ? ['keluarga', 'grup', 'nusantara', 'adem', 'santai', 'malam']
            : ['alam', 'santai', 'tenang', 'healing', 'keluarga', 'foto', 'sunset'];

      const mood_tags = [
        moodPool[h % moodPool.length],
        moodPool[(h + 2) % moodPool.length],
        popularity_tier === 'kurang_populer' ? 'hidden-gem' : 'populer',
      ];

      itemsForCat.push({
        id: `cat-${catKey}-${slugBase}`,
        slug: slugBase,
        name: venue.name,
        category: catKey,
        city: geo.city,
        province: geo.province,
        address: `Kawasan ${geo.city}, ${geo.province}`,
        description:
          catKey === 'cafe'
            ? `${venue.name} di ${geo.city} — tempat ngopi & WFC dengan suasana ${mood_tags[0]} (${localGallery.length} foto dokumentasi tempat).`
            : catKey === 'restoran'
              ? `${venue.name} di ${geo.city} — destinasi kuliner ${mood_tags[0]} cocok untuk keluarga & rombongan.`
              : `${venue.name} di ${geo.city}, ${geo.province} — destinasi wisata ${popularity_tier === 'kurang_populer' ? 'hidden gem yang tenang dan masih asri' : 'favorit wisatawan'}.`,
        image_url: localGallery[0],
        gallery_images: localGallery,
        lat,
        lng,
        rating: Number((4.3 + ((h % 7) * 0.1)).toFixed(1)),
        review_count,
        price_per_person: price,
        mood_tags,
        facilities:
          catKey === 'cafe'
            ? {
                wifi: true,
                wifi_mbps: 80 + (h % 4) * 40,
                power_outlets: h % 5 !== 0,
                outdoor: h % 2 === 0,
                open_24h: h % 6 === 0,
                ac: true,
              }
            : catKey === 'restoran'
              ? {
                  outdoor: h % 2 === 0,
                  kids_area: h % 3 === 0,
                  group_table: true,
                  halal: true,
                  parking: true,
                }
              : {
                  outdoor: true,
                  parking: true,
                  photo_spot: true,
                  kids_area: h % 2 === 0,
                },
        is_newly_opened,
        source_type: 'curated',
        status_badge:
          popularity_tier === 'kurang_populer'
            ? 'Hidden Gem'
            : is_newly_opened
              ? 'Baru Buka'
              : popularity_tier === 'populer'
                ? 'Terpopuler'
                : 'Favorit Lokal',
        opening_hours: catKey === 'cafe' && h % 6 === 0 ? 'Buka 24 Jam' : '08:00 – 22:00 WIB',
        reported_by: null,
        created_at: new Date(Date.now() - (h % 45) * 86400000).toISOString(),
        popularity_tier,
        popularity_score,
        monitoring_status,
        last_checked_at: new Date().toISOString(),
      });
    }

    catalog.push(...itemsForCat);
  }

  // Prune orphaned non-referenced images from public/images/catalog
  let pruned = 0;
  for (const catKey of ['wisata', 'restoran', 'cafe']) {
    const dir = path.join(process.cwd(), 'public', 'images', 'catalog', catKey);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const full = path.resolve(path.join(dir, file));
      if (!keepPaths.has(full)) {
        fs.unlinkSync(full);
        pruned++;
      }
    }
  }

  fs.writeFileSync('src/data/placesCatalog.json', JSON.stringify(catalog, null, 2), 'utf8');
  console.log('FINAL STRICT INDONESIAN CATALOG:', {
    total: catalog.length,
    wisata: catalog.filter((x) => x.category === 'wisata').length,
    restoran: catalog.filter((x) => x.category === 'restoran').length,
    cafe: catalog.filter((x) => x.category === 'cafe').length,
    populer: catalog.filter((x) => x.popularity_tier === 'populer').length,
    menengah: catalog.filter((x) => x.popularity_tier === 'menengah').length,
    kurang_populer: catalog.filter((x) => x.popularity_tier === 'kurang_populer').length,
    multi_photo: catalog.filter((x) => x.gallery_images.length > 1).length,
    keptLocalFiles: keepPaths.size,
    prunedOldFiles: pruned,
  });
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
