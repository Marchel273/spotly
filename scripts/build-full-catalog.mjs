import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HEADERS = {
  'User-Agent': 'TripWeCatalogBuilder/1.0 (https://tripwe.local; contact@tripwe.local)',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CITY_MAP = [
  { match: ['yogyakarta', 'jogja', 'sleman', 'bantul', 'kalasan', 'kotabaru', 'prawirotaman', 'malioboro', 'prambanan', 'borobudur', 'kaliurang', 'pakem', 'gunungkidul', 'kulon progo', 'taman sari', 'parangtritis', 'soragan', 'obelix', 'ngaglik', 'pogung', 'palagan', 'klotok', 'breksi', 'heha', 'kecebong', ', yo'], city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 },
  { match: ['jakarta', 'menteng', 'senopati', 'kemang', 'kota tua', 'cikini', 'kelapa gading', 'pik', 'blok m', 'tebet', 'sudirman', 'kuningan', 'ancol', 'pluit', 'gambir', 'glodok', 'sabang', 'thamrin', 'fatmawati', 'senayan', 'kebayoran', 'batavia', 'monas', 'betawi', ', jk'], city: 'Jakarta', province: 'DKI Jakarta', lat: -6.2088, lng: 106.8456 },
  { match: ['bandung', 'lembang', 'dago', 'braga', 'ciwidey', 'kawah putih', 'sukabumi', 'bogor', 'puncak', 'garut', 'pangandaran', 'cirebon', 'ciamis', 'bekasi', 'depok', 'tangerang', 'alun-alun bogor', 'sumedang', 'tasikmalaya', 'kota wisata', 'bober', 'paberik aroma', 'kampung daun', ', jb'], city: 'Bandung', province: 'Jawa Barat', lat: -6.9175, lng: 107.6191 },
  { match: ['semarang', 'solo', 'surakarta', 'dieng', 'magelang', 'karimunjawa', 'ungaran', 'salatiga', 'purwokerto', 'tegal', 'pekalongan', 'kudus', 'jepara', 'klaten', 'boyolali', 'dusun semilir', 'lawang sewu', 'kota lama', 'lasem', 'skaten', 'tekodeko', 'margo redjo', 'toko oen', ', jt'], city: 'Semarang', province: 'Jawa Tengah', lat: -6.9667, lng: 110.4167 },
  { match: ['surabaya', 'malang', 'batu', 'bromo', 'ijen', 'banyuwangi', 'pacitan', 'jombang', 'kediri', 'mojokerto', 'pasuruan', 'probolinggo', 'ngawi', 'kajoetangan', 'saradan', 'madura', 'trenggalek', 'tumpak sewu', 'madakaripura', 'tunjungan', 'maspati', ', ji'], city: 'Malang', province: 'Jawa Timur', lat: -7.9666, lng: 112.6326 },
  { match: ['bali', 'ubud', 'seminyak', 'canggu', 'kuta', 'sanur', 'denpasar', 'nusa penida', 'uluwatu', 'tanah lot', 'jatiluwih', 'kintamani', 'batur', 'bedugul', 'jimbaran', 'gianyar', 'tabanan', 'buleleng', 'karangasem', 'singaraja', 'umalas', 'penglipuran', 'bebek bengil', 'hanoman', 'tegallalang'], city: 'Ubud', province: 'Bali', lat: -8.5069, lng: 115.2625 },
  { match: ['lombok', 'gili', 'mataram', 'senggigi', 'rinjani', 'mandalika', 'tanjung aan', 'merese'], city: 'Lombok', province: 'Nusa Tenggara Barat', lat: -8.5833, lng: 116.1167 },
  { match: ['komodo', 'labuan bajo', 'flores', 'kelimutu', 'sumba', 'kupang', 'alor', 'padar'], city: 'Labuan Bajo', province: 'Nusa Tenggara Timur', lat: -8.4964, lng: 119.8877 },
  { match: ['medan', 'toba', 'samosir', 'berastagi', 'simalungun', 'aek nauli', 'sipiso', 'linting', 'manigom', 'parapat', 'siantar', 'binjai', 'tip top', 'ucok durian', ', su'], city: 'Medan', province: 'Sumatera Utara', lat: 3.5952, lng: 98.6722 },
  { match: ['padang', 'bukittinggi', 'sumatera barat', 'alahan panjang', 'lintau', 'sianok', 'jam gadang', 'pato', 'singkarak', 'maninjau', 'payakumbuh', 'solok', 'batusangkar', 'puncak gagoan', 'aua sarumpun', 'chinangkiek', 'sirukam', 'tabek patah', 'runciang', 'minang', 'coffeenary', ', sb'], city: 'Padang', province: 'Sumatera Barat', lat: -0.9471, lng: 100.4172 },
  { match: ['palembang', 'jambi', 'lampung', 'bangka', 'belitung', 'aceh', 'sabang', 'banda aceh', 'bengkulu', 'riau', 'pekanbaru', 'batam', 'bintan', 'sungailiat', 'pangkalpinang', 'way kambas', 'pahawang', 'kong djie', 'ngupiday', 'ilir', ', ss', ', ja'], city: 'Palembang', province: 'Sumatera Selatan', lat: -2.9761, lng: 104.7754 },
  { match: ['makassar', 'losari', 'toraja', 'bulukumba', 'bira', 'apparalang', 'maros', 'rammang', 'bantimurung', 'manado', 'bunaken', 'wakatobi', 'kendari', 'palu', 'gorontalo', 'minahasa'], city: 'Makassar', province: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327 },
  { match: ['kalimantan', 'banjarmasin', 'balikpapan', 'samarinda', 'palangka raya', 'pontianak', 'derawan', 'berau', 'bincau', 'banjarbaru', 'tarakan', 'sanggau'], city: 'Balikpapan', province: 'Kalimantan Timur', lat: -1.2379, lng: 116.8529 },
  { match: ['papua', 'raja ampat', 'sorong', 'jayapura', 'sentani', 'merauke', 'manokwari', 'wamena', 'biak', 'timika', 'wasur', 'lorentz'], city: 'Raja Ampat', province: 'Papua Barat Daya', lat: -0.2333, lng: 130.5167 },
];

function inferCity(name, rawTitle, sourceCat) {
  const hay = `${name} ${rawTitle} ${sourceCat}`.toLowerCase();
  for (const entry of CITY_MAP) {
    if (entry.match.some((m) => hay.includes(m))) {
      return entry;
    }
  }
  return { city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 };
}

function cleanPlaceName(rawTitle) {
  let name = rawTitle
    .replace(/^File:/i, '')
    .replace(/\.(jpg|jpeg|png|webp)$/i, '')
    .replace(/\+arya\+/gi, '')
    .replace(/["^_]+/g, ' ')
    .replace(/\s*-\s*panoramio.*$/i, '')
    .replace(/^\s*panoramio\s*-\s*/i, '')
    .replace(/\s*\(panoramio.*\)/i, '')
    .replace(/\s*-\s*img\s*\d+$/i, '')
    .replace(/\s*\(\d+\)\s*$/g, '')
    .replace(/\s*\(20\d{2}[^)]*\)/gi, '')
    .replace(/\s*\(\d{4,}\)/g, '')
    .replace(/-\s*\d{6,}$/g, '')
    .replace(/\s+(20\d{2}|19\d{2})\s*$/g, '')
    .replace(/\s+-\s*\d{1,2}\s*$/g, '')
    .replace(/\s+\d{1,2}\s*$/g, '')
    .replace(/,\s*(YO|JK|JB|JT|JI|SS|JA|SB|SU|RI|BA)\b/gi, '')
    .replace(/,\s*(Indonesia|Jakarta|Bali|Yogyakarta|Bandung|Medan|Semarang|Surabaya|Palembang|Padang|Bogor|Malang|Solo).*$/i, '')
    .replace(/\s*\([^)]*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  name = name
    .replace(/^(Interior of|Panorama of Interior of|Tampak depan|Tampak samping|Suasana dari depan|Suasana|Bagian Dalam|View Dari|View of|Paved Road Through|Owl at|Entrance of|Front view of|Mampir ke|A view of|Pemandangan|Bermain-main di|Berdiskusi saat|Berdiskusi selama|Seorang|Waiting|Cupping kopi di|Our Favorite Menu at)\s+/i, '')
    .replace(/\s+(di|at|in)\s+(Indonesia|Yogyakarta|Jakarta|Bandung|Bali|Medan|Semarang|Surabaya|Bangka|Pangkalpinang|Sungailiat)$/i, '')
    .replace(/\s+-\s*$/, '')
    .trim();

  if (name.length > 0 && name[0] === name[0].toLowerCase()) {
    name = name[0].toUpperCase() + name.slice(1);
  }
  return name;
}

function isStrictlyValidVenue(name, rawTitle, category) {
  if (!name || name.length < 4 || name.length > 54) return false;
  const lower = `${name} ${rawTitle}`.toLowerCase();

  const reject = [
    'stamp', 'colnect', 'logo', 'icon', 'diagram', 'chart', 'poster', 'flyer',
    'panoramio - dagoxs', 'aitape', 'malaysia', 'singapore', 'thailand', 'laos',
    'rotterdam', 'amsterdam', 'japan', 'china', 'korea', 'taiwan', 'vietnam',
    'philippines', 'australia', 'netherlands', 'london', 'paris', 'berlin',
    'clouds over', 'cloudscape', 'foggy morning', 'skyline', 'pemotor',
    'wikicendekia', 'mauro ramos', 'epl', 'musholla', 'masjid', 'kantor',
    'bandara', 'airport', 'stasiun', 'terminal', 'hospital', 'rsud', 'universitas',
    'cemetery', 'makam', 'grave', 'wedding', 'funeral', 'street in', 'empty street',
    'pawang ular', 'giant eel', 'knight armor', 'sf0001', '1p5a', 'dsc', 'pxl',
    'a bowl of', 'hookah', 'snack,', 'a lake in', 'garis pantai', 'bingkai dalam',
    'ali apong', 'penang', 'ipoh', 'johor', 'kuching', 'kuala lumpur', 'sarawak', 'sabah',
    'manila', 'bangkok', 'phuket', 'chiang mai', 'hanoi', 'saigon',
    'internet cafe', 'wank internet', 'halte trans', 'akte pendirian', 'asosiasi kopi',
    'tari molong', 'sample biji', 'sisa air', 'penyajian kopi', 'secangkir kopi',
    'kopi-fest', 'ke uni eropa', 'kopi mendunia', 'menyeduh kopi', 'cevit cat',
    'menggiling biji', 'sangrai kopi tradisional', 'o!save', 'toast products',
    'kopi luwak', 'kopi-tubruk', 'kopi tubruk jakarta', 'kopi joss', 'kopi jahe',
    'kopi hazelnut', 'king gayo', 'februari', 'semusim', 'wiki', 'wikimedia',
    'img20', 'img_', 'vid_', 'screenshot', 'sertifikat', 'menu ', 'daftar harga',
    'buildings at braga', 'cafe at near', 'a warkop or', 'warung kopi or',
    'caffe latte', 'tester coffee', 'avocado cube',
  ];
  if (reject.some((r) => lower.includes(r))) return false;
  if (/^\d+$/.test(name)) return false;

  if (category === 'cafe') {
    const ok = /(kopi|kafe|cafe|café|coffee|koffie|roastery|espresso|seduh|warkop|kedai|kurasu|coffeenary|bober|tuku|janji jiwa|kenangan|filosofi|anomali|starbucks|maxx|excelso|j\.co|tekodeko|mutual|ngupiday|le bridge|roemah marly|vilo|naiki|bataputih|kita by|redsoul|tanamera|fore|common grounds|koultoura|giyanti|gordi|pigeonhole|seniman|revolver|sejiwa|kong djie|fotokoffie|kongkow|caramel|aroma|masa moeda|pondok kopi|omah kopi)/i.test(lower);
    return ok && name.split(' ').length >= 2;
  }

  if (category === 'restoran') {
    const ok = /(resto|restoran|restaurant|warung|rumah makan|rm |bistro|kitchen|eatery|dapur|dapoer|saung|joglo|bale|bebek|ayam|bakmi|gudeg|soto|sate|bakso|mie |seafood|ikan bakar|tip top|toko oen|batavia|mang engking|kecebong|padang|sunda|dining|grill|steak|pizza|sushi|vegetarian|geprek|penyet|pecel|rawon|lesehan|kampung|durian|food|depot)/i.test(lower);
    return ok && name.split(' ').length >= 2;
  }

  // wisata
  return name.split(' ').length >= 2;
}

function normalizeKey(name) {
  return name
    .toLowerCase()
    .replace(/\b(resto|restoran|restaurant|cafe|café|warung|rumah makan|kedai)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 3)
    .join(' ');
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
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  throw new Error('Rate limited');
}

async function searchMoreCafesAndRestos() {
  const queries = [
    { cat: 'cafe', q: 'intitle:"Kopi" intitle:"Jakarta" OR intitle:"Bandung" OR intitle:"Jogja" OR intitle:"Yogyakarta"' },
    { cat: 'cafe', q: 'intitle:"Coffee" intitle:"Bali" OR intitle:"Ubud" OR intitle:"Canggu" OR intitle:"Seminyak"' },
    { cat: 'cafe', q: 'intitle:"Cafe" intitle:"Bandung" OR intitle:"Surabaya" OR intitle:"Semarang" OR intitle:"Malang"' },
    { cat: 'cafe', q: 'intitle:"Cafe" intitle:"Makassar" OR intitle:"Medan" OR intitle:"Solo" OR intitle:"Bogor"' },
    { cat: 'cafe', q: 'intitle:"Kedai" intitle:"Kopi"' },
    { cat: 'cafe', q: 'intitle:"Kafe" intitle:"Bandung" OR intitle:"Surabaya" OR intitle:"Medan" OR intitle:"Makassar"' },
    { cat: 'cafe', q: 'intitle:"Warkop" OR intitle:"Roastery" Indonesia' },
    { cat: 'cafe', q: 'intitle:"Starbucks" Jakarta OR Bandung OR Bali OR Surabaya OR Yogyakarta' },
    { cat: 'cafe', q: 'intitle:"Excelso" OR intitle:"Anomali" OR intitle:"Maxx Coffee" OR intitle:"Tuku"' },
  ];
  const extra = [];
  for (const item of queries) {
    const data = await commonsApi({
      action: 'query',
      list: 'search',
      srsearch: item.q,
      srnamespace: '6',
      srlimit: '50',
    });
    await sleep(170);
    for (const r of data.query?.search || []) {
      extra.push({ title: r.title, sourceCat: `search:${item.q}` });
    }
  }
  return extra;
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
      await sleep(600);
    }
  }
  return false;
}

async function run() {
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts', 'wikimedia-raw.json'), 'utf8'));
  const cleanFileCachePath = path.join(process.cwd(), 'scripts', 'curated-venues-clean.json');
  const prevCurated = fs.existsSync(cleanFileCachePath) ? JSON.parse(fs.readFileSync(cleanFileCachePath, 'utf8')) : null;

  const extraCafeSearch = await searchMoreCafesAndRestos();

  const buildGroups = (rawItems, extraItems, category) => {
    const merged = new Map();
    for (const item of [...rawItems, ...extraItems]) {
      if (!merged.has(item.title)) merged.set(item.title, item);
    }
    const groups = new Map();
    for (const f of merged.values()) {
      const clean = cleanPlaceName(f.title);
      if (!isStrictlyValidVenue(clean, f.title, category)) continue;
      const key = normalizeKey(clean);
      if (!key || key.length < 3) continue;
      if (!groups.has(key)) {
        const geo = inferCity(clean, f.title, f.sourceCat || '');
        groups.set(key, {
          name: clean,
          category,
          city: geo.city,
          province: geo.province,
          lat: geo.lat,
          lng: geo.lng,
          files: [],
        });
      }
      const g = groups.get(key);
      if (!g.files.includes(f.title) && g.files.length < 4) {
        g.files.push(f.title);
      }
    }
    return Array.from(groups.values());
  };

  // Use raw + prevCurated files
  const extractFilesFromCurated = (arr) =>
    (arr || []).flatMap((v) => v.files.map((title) => ({ title, sourceCat: v.city })));

  const wisataGroups = buildGroups(raw.wisata, extractFilesFromCurated(prevCurated?.wisata), 'wisata');
  const restoGroups = buildGroups(raw.restoran, extractFilesFromCurated(prevCurated?.restoran), 'restoran');
  const cafeGroups = buildGroups(raw.cafe, [...extractFilesFromCurated(prevCurated?.cafe), ...extraCafeSearch], 'cafe');

  console.log('Strict venue counts:', {
    wisata: wisataGroups.length,
    restoran: restoGroups.length,
    cafe: cafeGroups.length,
  });

  // Sort so multi-photo venues come first, take up to 110 per category (330 total)
  const pickTop = (arr, limit = 110) =>
    arr
      .sort((a, b) => b.files.length - a.files.length || a.name.localeCompare(b.name))
      .slice(0, limit);

  const selected = {
    wisata: pickTop(wisataGroups, 108),
    restoran: pickTop(restoGroups, 108),
    cafe: pickTop(cafeGroups, 108),
  };

  const allFileTitles = Array.from(
    new Set([
      ...selected.wisata.flatMap((v) => v.files),
      ...selected.restoran.flatMap((v) => v.files),
      ...selected.cafe.flatMap((v) => v.files),
    ])
  );
  console.log(`Fetching imageinfo for ${allFileTitles.length} Wikimedia files...`);
  const imageInfoMap = await fetchImageInfoBatch(allFileTitles);
  console.log(`Resolved ${imageInfoMap.size} image URLs.`);

  const catalog = [];
  const hashSeed = (str) => crypto.createHash('md5').update(str).digest().readUInt32BE(0);

  for (const catKey of ['wisata', 'restoran', 'cafe']) {
    const list = selected[catKey];
    let idx = 0;
    for (const venue of list) {
      idx++;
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
        const ok = await downloadImage(info.thumbUrl, destAbs);
        await sleep(90);
        if (ok) {
          localGallery.push(destRel);
        }
      }

      if (localGallery.length === 0) continue;

      const h = hashSeed(venue.name + catKey);
      // Distribute popularity: ~35% populer, ~35% menengah, ~30% kurang_populer (hidden gems)
      let popularity_tier = 'menengah';
      let popularity_score = 55 + (h % 23);
      let review_count = 320 + (h % 2400);

      if (localGallery.length >= 2 || idx <= 36) {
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
      const lat = realLat ?? Number((venue.lat + latJitter).toFixed(5));
      const lng = realLng ?? Number((venue.lng + lngJitter).toFixed(5));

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

      catalog.push({
        id: `cat-${catKey}-${slugBase}`,
        slug: slugBase,
        name: venue.name,
        category: catKey,
        city: venue.city,
        province: venue.province,
        address: `Kawasan ${venue.city}, ${venue.province}`,
        description:
          catKey === 'cafe'
            ? `${venue.name} di ${venue.city} — tempat ngopi & WFC dengan suasana ${mood_tags[0]} dan ${localGallery.length} foto dokumentasi tempat.`
            : catKey === 'restoran'
              ? `${venue.name} di ${venue.city} — destinasi kuliner ${mood_tags[0]} cocok untuk keluarga & rombongan.`
              : `${venue.name} di ${venue.city}, ${venue.province} — destinasi wisata ${popularity_tier === 'kurang_populer' ? 'hidden gem yang tenang dan masih asri' : 'favorit wisatawan'}.`,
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
  }

  const finalCounts = {
    total: catalog.length,
    wisata: catalog.filter((x) => x.category === 'wisata').length,
    restoran: catalog.filter((x) => x.category === 'restoran').length,
    cafe: catalog.filter((x) => x.category === 'cafe').length,
    populer: catalog.filter((x) => x.popularity_tier === 'populer').length,
    menengah: catalog.filter((x) => x.popularity_tier === 'menengah').length,
    kurang_populer: catalog.filter((x) => x.popularity_tier === 'kurang_populer').length,
    multi_photo: catalog.filter((x) => x.gallery_images.length > 1).length,
  };
  console.log('FINAL HARVESTED CATALOG:', finalCounts);

  fs.writeFileSync(
    path.join(process.cwd(), 'src', 'data', 'placesCatalog.json'),
    JSON.stringify(catalog, null, 2)
  );
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
