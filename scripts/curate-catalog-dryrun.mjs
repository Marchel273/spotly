import fs from 'node:fs';
import path from 'node:path';

const HEADERS = {
  'User-Agent': 'TripWeCatalogBuilder/1.0 (https://tripwe.local; contact@tripwe.local)',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CITY_MAP = [
  { match: ['yogyakarta', 'jogja', 'sleman', 'bantul', 'kalasan', 'kotabaru', 'prawirotaman', 'malioboro', 'prambanan', 'borobudur', 'kaliurang', 'pakem', 'gunungkidul', 'kulon progo', 'taman sari', 'parangtritis', 'soragan'], city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 },
  { match: ['jakarta', 'menteng', 'senopati', 'kemang', 'kota tua', 'cikini', 'kelapa gading', 'pik', 'blok m', 'tebet', 'sudirman', 'kuningan', 'ancol', 'pluit', 'gambir', 'glodok', 'sabang', 'thamrin'], city: 'Jakarta', province: 'DKI Jakarta', lat: -6.2088, lng: 106.8456 },
  { match: ['bandung', 'lembang', 'dago', 'braga', 'ciwidey', 'kawah putih', 'sukabumi', 'bogor', 'puncak', 'garut', 'pangandaran', 'cirebon', 'ciamis', 'bekasi', 'depok', 'tangerang'], city: 'Bandung', province: 'Jawa Barat', lat: -6.9175, lng: 107.6191 },
  { match: ['semarang', 'solo', 'surakarta', 'dieng', 'magelang', 'karimunjawa', 'ungaran', 'salatiga', 'purwokerto', 'tegal', 'pekalongan', 'kudus', 'jepara', 'klaten', 'boyolali', 'dusun semilir', 'lawang sewu'], city: 'Semarang', province: 'Jawa Tengah', lat: -6.9667, lng: 110.4167 },
  { match: ['surabaya', 'malang', 'batu', 'bromo', 'ijen', 'banyuwangi', 'pacitan', 'jombang', 'kediri', 'mojokerto', 'pasuruan', 'probolinggo', 'ngawi', 'kajoetangan', 'saradan', 'madura'], city: 'Malang', province: 'Jawa Timur', lat: -7.9666, lng: 112.6326 },
  { match: ['bali', 'ubud', 'seminyak', 'canggu', 'kuta', 'sanur', 'denpasar', 'nusa penida', 'uluwatu', 'tanah lot', 'jatiluwih', 'kintamani', 'batur', 'bedugul', 'jimbaran', 'gianyar', 'tabanan', 'buleleng', 'karangasem', 'singaraja'], city: 'Ubud', province: 'Bali', lat: -8.5069, lng: 115.2625 },
  { match: ['lombok', 'gili', 'mataram', 'senggigi', 'rinjani', 'mandalika', 'kuta lombok'], city: 'Lombok', province: 'Nusa Tenggara Barat', lat: -8.5833, lng: 116.1167 },
  { match: ['komodo', 'labuan bajo', 'flores', 'kelimutu', 'sumba', 'kupang'], city: 'Labuan Bajo', province: 'Nusa Tenggara Timur', lat: -8.4964, lng: 119.8877 },
  { match: ['medan', 'toba', 'samosir', 'berastagi', 'simalungun', 'aek nauli', 'sipiso', 'linting', 'manigom', 'parapat', 'siantar', 'binjai'], city: 'Medan', province: 'Sumatera Utara', lat: 3.5952, lng: 98.6722 },
  { match: ['padang', 'bukittinggi', 'sumatra', 'sumatera barat', 'alahan panjang', 'lintau', 'sianok', 'jam gadang', 'pato', 'singkarak', 'maninjau', 'payakumbuh', 'solok', 'batusangkar', 'puncak gagoan', 'aua sarumpun', 'chinangkiek', 'sirukam', 'tabek patah'], city: 'Padang', province: 'Sumatera Barat', lat: -0.9471, lng: 100.4172 },
  { match: ['palembang', 'jambi', 'lampung', 'bangka', 'belitung', 'aceh', 'sabang', 'banda aceh', 'bengkulu', 'riau', 'pekanbaru', 'batam', 'bintan'], city: 'Palembang', province: 'Sumatera Selatan', lat: -2.9761, lng: 104.7754 },
  { match: ['makassar', 'losari', 'toraja', 'bulukumba', 'bira', 'apparalang', 'maros', 'rammang', 'bantimurung', 'manado', 'bunaken', 'wakatobi', 'kendari', 'palu', 'gorontalo'], city: 'Makassar', province: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327 },
  { match: ['kalimantan', 'banjarmasin', 'balikpapan', 'samarinda', 'palangka raya', 'pontianak', 'derawan', 'berau', 'bincau', 'banjarbaru', 'tarakan'], city: 'Balikpapan', province: 'Kalimantan Timur', lat: -1.2379, lng: 116.8529 },
  { match: ['papua', 'raja ampat', 'sorong', 'jayapura', 'sentani', 'merauke', 'manokwari', 'wamena', 'biak', 'timika'], city: 'Raja Ampat', province: 'Papua Barat Daya', lat: -0.2333, lng: 130.5167 },
];

function cleanPlaceName(rawTitle) {
  let name = rawTitle
    .replace(/^File:/i, '')
    .replace(/\.(jpg|jpeg|png|webp)$/i, '')
    .replace(/^"+|"+$/g, '')
    .replace(/"\+arya\+"\s*/gi, '')
    .replace(/\s*-\s*panoramio.*$/i, '')
    .replace(/^\s*panoramio\s*-\s*/i, '')
    .replace(/\s*\(panoramio.*\)/i, '')
    .replace(/\s*\(\d{4,}\)\s*$/g, '')
    .replace(/\s*[-–]\s*img\s*\d+$/i, '')
    .replace(/\s*\(\d+\)\s*$/g, '')
    .replace(/\s+(0?\d|1\d|20\d{2})$/g, '')
    .replace(/\s+\d{1,2}\s*$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip prefix descriptors like "Interior of ", "Tampak depan ", "View Dari ", "Suasana "
  name = name
    .replace(/^(Interior of|Panorama of Interior of|Tampak depan|Tampak samping|Suasana dari depan|Suasana|Bagian Dalam|View Dari|View of|Paved Road Through|Owl at|Entrance of|Front view of)\s+/i, '')
    .replace(/,\s*(Indonesia|Jakarta|Bali|Yogyakarta|Bandung|Medan|Semarang|Surabaya|Palembang|Padang).*$/i, '')
    .trim();

  return name;
}

function isUsefulNamedVenue(name, category) {
  if (!name || name.length < 4 || name.length > 68) return false;
  if (/^\d+[\s\dA-Za-z-]*$/.test(name)) return false;
  if (/^(img|dsc|pxl|wa|p10|photo|image|pic|camera|untitled|bridge|snack|musholla|food|drink|cup|latte|coffee|tea|rice|noodle|nasi|soto|bakso)\b/i.test(name) && name.split(' ').length <= 2) {
    return false;
  }
  const lower = name.toLowerCase();
  if (/(kantor|masjid|musholla|bandara|airport|pelabuhan|stasiun|terminal|spbu|rsud|hospital|puskesmas|sekolah|universitas|bank |atm |toll|jalan raya|macet|demo|protest|cemetery|makam)/i.test(lower)) {
    return false;
  }
  if (category === 'cafe') {
    // Allow genuine cafe/coffee/kafe/kedai/warung kopi/tea/roastery/bistro/bakery names
    if (/(kopi|kafe|cafe|café|coffee|koffie|roastery|espresso|latte|brew|seduh|warkop|kedai|teahouse|tea|patisserie|bakery|starbucks|anomali|janji jiwa|tuku|kenangan|filosofi|maxx|bober|kurasu|coffeenary|mutual|ngupiday|le bridge|roemah|vilo|naiki|bataputih|kita)/i.test(lower)) {
      return true;
    }
    return name.split(' ').length >= 2;
  }
  return true;
}

function normalizeKey(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 4)
    .join(' ');
}

function inferCity(rawTitle, sourceCat) {
  const hay = `${rawTitle} ${sourceCat}`.toLowerCase();
  for (const entry of CITY_MAP) {
    if (entry.match.some((m) => hay.includes(m))) {
      return entry;
    }
  }
  return { city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 };
}

async function commonsApi(params) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({ format: 'json', origin: '*', ...params });
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function supplementCategory(category, existingFiles) {
  const extraQueries =
    category === 'cafe'
      ? [
          'Starbucks Indonesia',
          'Kopi Kenangan OR Janji Jiwa',
          'Warkop Indonesia',
          'Kafe Yogyakarta OR Bandung OR Jakarta',
          'Coffee Indonesia shop',
          'Kopi Luwak Bali OR Ubud cafe',
          'Cafe Bali Seminyak OR Canggu OR Ubud',
          'Cafe Surabaya OR Malang OR Solo',
          'Cafe Makassar OR Manado OR Medan',
          'Espresso OR Latte Indonesia cafe',
        ]
      : category === 'restoran'
        ? [
            'Rumah Makan Padang Indonesia',
            'Warung Bali OR Ubud',
            'Bakso OR Soto OR Sate Indonesia restaurant',
            'Restaurant Surabaya OR Semarang OR Solo',
            'Restoran Sunda Bandung OR Bogor',
            'Restoran Makassar OR Manado',
          ]
        : [
            'Pantai Indonesia wisata',
            'Curug Jawa Barat',
            'Candi Jawa Tengah OR Jawa Timur',
            'Danau Indonesia wisata',
          ];

  const all = [...existingFiles];
  const seen = new Set(all.map((x) => x.title));
  for (const q of extraQueries) {
    const data = await commonsApi({
      action: 'query',
      list: 'search',
      srsearch: q,
      srnamespace: '6',
      srlimit: '50',
    });
    await sleep(160);
    for (const item of data.query?.search || []) {
      if (!seen.has(item.title) && /\.(jpg|jpeg|png|webp)$/i.test(item.title)) {
        seen.add(item.title);
        all.push({ title: item.title, sourceCat: `search:${q}` });
      }
    }
  }
  return all;
}

function groupIntoVenues(files, category) {
  const groups = new Map();
  for (const f of files) {
    const clean = cleanPlaceName(f.title);
    if (!isUsefulNamedVenue(clean, category)) continue;
    const key = normalizeKey(clean);
    if (!key) continue;
    if (!groups.has(key)) {
      const geo = inferCity(f.title, f.sourceCat);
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
}

async function run() {
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts', 'wikimedia-raw.json'), 'utf8'));

  const result = {};
  for (const cat of ['wisata', 'restoran', 'cafe']) {
    let files = raw[cat];
    let venues = groupIntoVenues(files, cat);
    if (venues.length < 115) {
      console.log(`Supplementing ${cat} (currently ${venues.length} venues)...`);
      files = await supplementCategory(cat, files);
      venues = groupIntoVenues(files, cat);
    }
    result[cat] = venues;
    console.log(`${cat}: ${venues.length} unique named venues, multi-photo venues: ${venues.filter(v => v.files.length > 1).length}`);
  }

  fs.writeFileSync(
    path.join(process.cwd(), 'scripts', 'curated-venues-preview.json'),
    JSON.stringify(result, null, 2)
  );
}

run().catch(console.error);
