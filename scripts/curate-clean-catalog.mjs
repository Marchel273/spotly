import fs from 'node:fs';
import path from 'node:path';

const HEADERS = {
  'User-Agent': 'TripWeCatalogBuilder/1.0 (https://tripwe.local; contact@tripwe.local)',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function commonsApi(params) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({ format: 'json', origin: '*', ...params });
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status === 429) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  throw new Error('Rate limited');
}

async function searchIntitle(query, limit = 100) {
  const results = [];
  let sroffset = 0;
  while (results.length < limit) {
    const data = await commonsApi({
      action: 'query',
      list: 'search',
      srsearch: query,
      srnamespace: '6',
      srlimit: '50',
      sroffset: String(sroffset),
    });
    await sleep(160);
    const batch = data.query?.search || [];
    if (batch.length === 0) break;
    for (const x of batch) {
      results.push({ title: x.title, sourceCat: `search:${query}` });
    }
    if (!data.continue?.sroffset) break;
    sroffset = data.continue.sroffset;
  }
  return results;
}

const CITY_MAP = [
  { match: ['yogyakarta', 'jogja', 'sleman', 'bantul', 'kalasan', 'kotabaru', 'prawirotaman', 'malioboro', 'prambanan', 'borobudur', 'kaliurang', 'pakem', 'gunungkidul', 'kulon progo', 'taman sari', 'parangtritis', 'soragan', 'obelix', 'ngaglik', 'pogung', 'palagan', ', yo'], city: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 },
  { match: ['jakarta', 'menteng', 'senopati', 'kemang', 'kota tua', 'cikini', 'kelapa gading', 'pik', 'blok m', 'tebet', 'sudirman', 'kuningan', 'ancol', 'pluit', 'gambir', 'glodok', 'sabang', 'thamrin', 'fatmawati', 'senayan', 'kebayoran', ', jk'], city: 'Jakarta', province: 'DKI Jakarta', lat: -6.2088, lng: 106.8456 },
  { match: ['bandung', 'lembang', 'dago', 'braga', 'ciwidey', 'kawah putih', 'sukabumi', 'bogor', 'puncak', 'garut', 'pangandaran', 'cirebon', 'ciamis', 'bekasi', 'depok', 'tangerang', 'alun-alun bogor', 'sumedang', 'tasikmalaya', ', jb'], city: 'Bandung', province: 'Jawa Barat', lat: -6.9175, lng: 107.6191 },
  { match: ['semarang', 'solo', 'surakarta', 'dieng', 'magelang', 'karimunjawa', 'ungaran', 'salatiga', 'purwokerto', 'tegal', 'pekalongan', 'kudus', 'jepara', 'klaten', 'boyolali', 'dusun semilir', 'lawang sewu', 'kota lama', 'lasem', 'skaten', ', jt'], city: 'Semarang', province: 'Jawa Tengah', lat: -6.9667, lng: 110.4167 },
  { match: ['surabaya', 'malang', 'batu', 'bromo', 'ijen', 'banyuwangi', 'pacitan', 'jombang', 'kediri', 'mojokerto', 'pasuruan', 'probolinggo', 'ngawi', 'kajoetangan', 'saradan', 'madura', 'trenggalek', 'tumpak sewu', 'madakaripura', 'tunjungan', ', ji'], city: 'Malang', province: 'Jawa Timur', lat: -7.9666, lng: 112.6326 },
  { match: ['bali', 'ubud', 'seminyak', 'canggu', 'kuta', 'sanur', 'denpasar', 'nusa penida', 'uluwatu', 'tanah lot', 'jatiluwih', 'kintamani', 'batur', 'bedugul', 'jimbaran', 'gianyar', 'tabanan', 'buleleng', 'karangasem', 'singaraja', 'umalas', 'canggu', 'penglipuran'], city: 'Ubud', province: 'Bali', lat: -8.5069, lng: 115.2625 },
  { match: ['lombok', 'gili', 'mataram', 'senggigi', 'rinjani', 'mandalika', 'tanjung aan', 'merese'], city: 'Lombok', province: 'Nusa Tenggara Barat', lat: -8.5833, lng: 116.1167 },
  { match: ['komodo', 'labuan bajo', 'flores', 'kelimutu', 'sumba', 'kupang', 'alor', 'padar'], city: 'Labuan Bajo', province: 'Nusa Tenggara Timur', lat: -8.4964, lng: 119.8877 },
  { match: ['medan', 'toba', 'samosir', 'berastagi', 'simalungun', 'aek nauli', 'sipiso', 'linting', 'manigom', 'parapat', 'siantar', 'binjai', 'tip top', 'ucok durian', ', su'], city: 'Medan', province: 'Sumatera Utara', lat: 3.5952, lng: 98.6722 },
  { match: ['padang', 'bukittinggi', 'sumatera barat', 'alahan panjang', 'lintau', 'sianok', 'jam gadang', 'pato', 'singkarak', 'maninjau', 'payakumbuh', 'solok', 'batusangkar', 'puncak gagoan', 'aua sarumpun', 'chinangkiek', 'sirukam', 'tabek patah', 'runciang', 'minang', ', sb'], city: 'Padang', province: 'Sumatera Barat', lat: -0.9471, lng: 100.4172 },
  { match: ['palembang', 'jambi', 'lampung', 'bangka', 'belitung', 'aceh', 'sabang', 'banda aceh', 'bengkulu', 'riau', 'pekanbaru', 'batam', 'bintan', 'sungailiat', 'pangkalpinang', 'way kambas', 'pahawang', ', ss', ', ja'], city: 'Palembang', province: 'Sumatera Selatan', lat: -2.9761, lng: 104.7754 },
  { match: ['makassar', 'losari', 'toraja', 'bulukumba', 'bira', 'apparalang', 'maros', 'rammang', 'bantimurung', 'manado', 'bunaken', 'wakatobi', 'kendari', 'palu', 'gorontalo', 'minahasa'], city: 'Makassar', province: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327 },
  { match: ['kalimantan', 'banjarmasin', 'balikpapan', 'samarinda', 'palangka raya', 'pontianak', 'derawan', 'berau', 'bincau', 'banjarbaru', 'tarakan', 'sanggau'], city: 'Balikpapan', province: 'Kalimantan Timur', lat: -1.2379, lng: 116.8529 },
  { match: ['papua', 'raja ampat', 'sorong', 'jayapura', 'sentani', 'merauke', 'manokwari', 'wamena', 'biak', 'timika', 'wasur', 'lorentz'], city: 'Raja Ampat', province: 'Papua Barat Daya', lat: -0.2333, lng: 130.5167 },
];

function inferCity(rawTitle, sourceCat) {
  const hay = `${rawTitle} ${sourceCat}`.toLowerCase();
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
    .replace(/-\s*(Palembang|Jakarta|Bandung|Yogyakarta|Medan|Semarang|Surabaya|Padang|Bogor|Malang|Bantul|Sleman).*$/i, '')
    .replace(/\s*\([^)]*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  name = name
    .replace(/^(Interior of|Panorama of Interior of|Tampak depan|Tampak samping|Suasana dari depan|Suasana|Bagian Dalam|View Dari|View of|Paved Road Through|Owl at|Entrance of|Front view of|Mampir ke|A view of|Pemandangan|Bermain-main di|Berdiskusi saat|Berdiskusi selama|Seorang|Waiting)\s+/i, '')
    .replace(/\s+(di|at|in)\s+(Indonesia|Yogyakarta|Jakarta|Bandung|Bali|Medan|Semarang|Surabaya|Bangka|Pangkalpinang|Sungailiat)$/i, '')
    .replace(/\s+-\s*$/, '')
    .trim();

  // Capitalize first letter cleanly if lowercase
  if (name.length > 0 && name[0] === name[0].toLowerCase()) {
    name = name[0].toUpperCase() + name.slice(1);
  }
  return name;
}

function isValidIndonesianVenue(name, rawTitle, category) {
  if (!name || name.length < 4 || name.length > 58) return false;
  const lower = `${name} ${rawTitle}`.toLowerCase();

  const rejectGlobal = [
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
    'manila', 'bangkok', 'phuket', 'chiang mai', 'hanoi', 'saigon', 'paris',
    'kopi luwak bali coffee plantation sign', 'harvesting', 'coffee beans', 'coffee plant',
    'coffee tree', 'coffee flower', 'roasting machine', 'wiki', 'wikimedia',
  ];
  if (rejectGlobal.some((r) => lower.includes(r))) return false;
  if (/^\d+$/.test(name)) return false;

  if (category === 'cafe') {
    const cafePositive = [
      'kopi', 'kafe', 'cafe', 'café', 'coffee', 'koffie', 'roastery', 'espresso',
      'seduh', 'warkop', 'kedai', 'kurasu', 'coffeenary', 'bober', 'tuku', 'janji jiwa',
      'kenangan', 'filosofi', 'anomali', 'starbucks', 'maxx', 'excelso', 'j.co',
      'tekodeko', 'mutual', 'ngupiday', 'le bridge', 'roemah marly', 'vilo', 'naiki',
      'bataputih', 'kita by', 'redsoul', 'tanamera', 'fore ', 'point coffee',
      'common grounds', 'koultoura', 'giyanti', 'gordi', 'pigeonhole', 'seniman',
      'revolver', 'sejiwa', 'two hands', 'nod ', 'kong djie', 'fotokoffie', 'kongkow',
      'dapoer', 'caramel', 'braga', 'warung kopi', 'tea',
    ];
    return cafePositive.some((p) => lower.includes(p));
  }

  if (category === 'restoran') {
    const restoPositive = [
      'resto', 'restoran', 'restaurant', 'warung', 'rumah makan', 'rm ', 'rm.',
      'bistro', 'kitchen', 'eatery', 'dapur', 'dapoer', 'saung', 'joglo', 'bale',
      'bebek', 'ayam', 'bakmi', 'gudeg', 'soto', 'sate', 'bakso', 'mie ', 'seafood',
      'ikan bakar', 'tip top', 'toko oen', 'batavia', 'mang engking', 'kecebong',
      'padang', 'sunda', 'kuliner', 'dining', 'grill', 'steak', 'pizza', 'sushi',
      'vegetarian', 'seafood', 'geprek', 'penyet', 'pecel', 'rawon', 'nasi', 'kedai',
      'durian', 'café', 'cafe', 'food', 'kantin', 'depot', 'lesehan', 'kampung',
    ];
    return restoPositive.some((p) => lower.includes(p)) || rawTitle.toLowerCase().includes('restaurant');
  }

  // wisata
  return name.split(' ').length >= 2 || /(bromo|ijen|toba|losari|ubud|sanur|kuta|dieng|prambanan|borobudur|ratu boko|karimunjawa|bunaken|wakatobi|kelimutu|derawan)/i.test(name);
}

function normalizeKey(name) {
  return name
    .toLowerCase()
    .replace(/\b(resto|restaurant|cafe|café|warung|rumah makan|kedai)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 3)
    .join(' ');
}

function groupVenues(files, category) {
  const groups = new Map();
  for (const f of files) {
    const clean = cleanPlaceName(f.title);
    if (!isValidIndonesianVenue(clean, f.title, category)) continue;
    const key = normalizeKey(clean);
    if (!key || key.length < 3) continue;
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

  // Add targeted intitle searches for Cafes & Restorans so all 100+ are razor-sharp Indonesian spots
  const cafeExtraQueries = [
    'intitle:Kopi indonesia OR jakarta OR bandung OR yogyakarta OR bali OR medan OR semarang',
    'intitle:Kafe indonesia OR jakarta OR bandung OR yogyakarta OR palembang OR malang',
    'intitle:Warkop indonesia OR bangka OR pontianak OR makassar OR aceh OR surabaya',
    'intitle:Kedai kopi indonesia OR jogja OR jakarta OR bandung OR bogor',
    'intitle:Coffee jakarta OR bandung OR yogyakarta OR bali OR semarang OR surabaya OR medan',
    'intitle:Cafe jakarta OR bandung OR yogyakarta OR semarang OR malang OR palembang OR bogor',
    'intitle:Starbucks jakarta OR bandung OR bali OR surabaya OR yogyakarta OR indonesia',
    'intitle:"Janji Jiwa" OR intitle:"Kopi Kenangan" OR intitle:"Kopi Tuku" OR intitle:"Filosofi Kopi"',
  ];

  const restoExtraQueries = [
    'intitle:Warung yogyakarta OR bali OR jakarta OR bandung OR surabaya OR semarang',
    'intitle:Restoran jakarta OR yogyakarta OR bandung OR medan OR padang OR makassar',
    'intitle:"Rumah Makan" indonesia OR padang OR sunda OR jakarta OR bandung',
    'intitle:Soto OR intitle:Gudeg OR intitle:Bakmi yogyakarta OR solo OR jakarta OR semarang',
    'intitle:Bebek OR intitle:Sate OR intitle:Bakso jakarta OR bandung OR bali OR yogyakarta',
  ];

  const wisataExtraQueries = [
    'intitle:Candi indonesia OR yogyakarta OR jawa',
    'intitle:Pantai yogyakarta OR bali OR lombok OR malang OR pacitan OR banyuwangi',
    'intitle:Curug jawa barat OR bogor OR bandung OR sukabumi OR garut',
    'intitle:Danau indonesia OR sumatera OR sulawesi OR kalimantan OR papua',
    'intitle:Air terjun indonesia OR sumatera OR bali OR lombok OR jawa',
  ];

  const mergeFiles = (base, extra) => {
    const m = new Map();
    for (const item of [...base, ...extra]) {
      if (!m.has(item.title)) m.set(item.title, item);
    }
    return Array.from(m.values());
  };

  let cafeExtra = [];
  for (const q of cafeExtraQueries) {
    cafeExtra.push(...(await searchIntitle(q, 80)));
  }

  let restoExtra = [];
  for (const q of restoExtraQueries) {
    restoExtra.push(...(await searchIntitle(q, 80)));
  }

  let wisataExtra = [];
  for (const q of wisataExtraQueries) {
    wisataExtra.push(...(await searchIntitle(q, 80)));
  }

  const curated = {
    wisata: groupVenues(mergeFiles(raw.wisata, wisataExtra), 'wisata'),
    restoran: groupVenues(mergeFiles(raw.restoran, restoExtra), 'restoran'),
    cafe: groupVenues(mergeFiles(raw.cafe, cafeExtra), 'cafe'),
  };

  console.log({
    wisata: curated.wisata.length,
    wisataMulti: curated.wisata.filter((x) => x.files.length > 1).length,
    restoran: curated.restoran.length,
    restoranMulti: curated.restoran.filter((x) => x.files.length > 1).length,
    cafe: curated.cafe.length,
    cafeMulti: curated.cafe.filter((x) => x.files.length > 1).length,
  });

  console.log('CAFE sample (first 30):', curated.cafe.slice(0, 30).map((x) => `${x.name} (${x.files.length}) [${x.city}]`));
  console.log('CAFE sample (90-120):', curated.cafe.slice(90, 120).map((x) => `${x.name} (${x.files.length}) [${x.city}]`));

  fs.writeFileSync(
    path.join(process.cwd(), 'scripts', 'curated-venues-clean.json'),
    JSON.stringify(curated, null, 2)
  );
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
