import fs from 'node:fs';

const HEADERS = {
  'User-Agent': 'TripWeCatalogBuilder/1.1 (https://tripwe.local; contact@tripwe.local)',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function commonsApi(params) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({ format: 'json', origin: '*', ...params });
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status === 429) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    const text = await res.text();
    if (text.startsWith('You are making too many')) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    return JSON.parse(text);
  }
  throw new Error('Wikimedia API rate limit persisted');
}

async function fetchCategoryRecursive(rootCat, maxDepth = 2, maxFiles = 260) {
  const visitedCats = new Set();
  const queue = [{ title: rootCat, depth: 0 }];
  const files = [];

  while (queue.length > 0 && files.length < maxFiles) {
    const { title, depth } = queue.shift();
    if (visitedCats.has(title)) continue;
    visitedCats.add(title);

    const data = await commonsApi({
      action: 'query',
      list: 'categorymembers',
      cmtitle: title,
      cmtype: 'subcat|file',
      cmlimit: '200',
    });
    await sleep(180);

    const members = data.query?.categorymembers || [];
    for (const m of members) {
      if (m.ns === 6) {
        files.push({ title: m.title, sourceCat: title });
      } else if (m.ns === 14 && depth < maxDepth) {
        const lowerSub = m.title.toLowerCase();
        if (
          !lowerSub.includes('logo') &&
          !lowerSub.includes('map') &&
          !lowerSub.includes('historical') &&
          !lowerSub.includes('dutch east indies') &&
          !lowerSub.includes('animal') &&
          !lowerSub.includes('food in ') &&
          !lowerSub.includes('internet café')
        ) {
          queue.push({ title: m.title, depth: depth + 1 });
        }
      }
    }
  }
  return files;
}

async function searchFiles(srsearch, limit = 50) {
  const data = await commonsApi({
    action: 'query',
    list: 'search',
    srsearch,
    srnamespace: '6',
    srlimit: String(limit),
  });
  await sleep(180);
  return (data.query?.search || []).map((r) => ({ title: r.title, sourceCat: `search:${srsearch}` }));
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
    .replace(/\s*-?\s*img\s*\d+$/i, '')
    .replace(/\s*\(\d+\)\s*$/g, '')
    .replace(/\s*\((20|19)\d{2}[^)]*\)/gi, '')
    .replace(/\s*\(\d{4,}\)/g, '')
    .replace(/-\s*\d{4,}$/g, '')
    .replace(/\s+(20\d{2}|19\d{2})(\d{4})?\s*$/g, '')
    .replace(/-\d{1,2}$/g, '')
    .replace(/\s+-\s*\d{1,2}\s*$/g, '')
    .replace(/\s+\d{1,2}\s*$/g, '')
    .replace(/\s*,\s*(YO|JK|JB|JT|JI|SS|JA|SB|SU|RI|BA)\b/gi, '')
    .replace(/,\s*(Indonesia|Jakarta|Bali|Yogyakarta|Bandung|Medan|Semarang|Surabaya|Palembang|Padang|Bogor|Malang|Solo).*$/i, '')
    .replace(/\s*\([^)]*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  name = name
    .replace(
      /^(Interior of|Panorama of Interior of|Tampak depan|Tampak samping|Suasana dari depan|Suasana|Bagian Dalam|Bagian Belakang|View Dari|View of|Paved Road Through|Owl at|Entrance of|Front view of|Mampir ke|A view of|Pemandangan|Bermain-main di|Berdiskusi saat|Berdiskusi selama|Seorang|Waiting|Cupping kopi di|Our Favorite Menu at|Enaknya Makan Ayam Goreng di|Ruang restoran|Dish di|Hidangan Laut di|Hidangan|Gazebo di|Sekitar|Dessert dan Main Course di|Outlet|Buildings at|Ceiling of|Activity in|Terpana oleh|Mengabadikan Bentangan|Berfoto di|Salah Satu Sudut|Papan Nama|Papan lampu|Papan Informasi|Pengunjung|Ruangan di|Kopi Hitam di|Mr Jimmy\s*-\s*|Western tourists at|Antique plafond @|Old pict @ old resto,)\s+/i,
      ''
    )
    .replace(/\s+(di|at|in)\s+(Indonesia|Yogyakarta|Jakarta|Bandung|Bali|Medan|Semarang|Surabaya|Bangka|Pangkalpinang|Sungailiat)$/i, '')
    .replace(/\s*-\s*(Bagian Dalam|Kolam Ikan|Foto|Fotografi|interior|exterior|Lantai \d+)$/i, '')
    .replace(/\s+-\s*$/, '')
    .trim();

  if (name.length > 0 && name[0] === name[0].toLowerCase()) {
    name = name[0].toUpperCase() + name.slice(1);
  }
  return name;
}

const INDONESIAN_CITIES_OR_TERMS = [
  'indonesia', 'jakarta', 'yogyakarta', 'jogja', 'sleman', 'bantul', 'prambanan', 'borobudur',
  'bandung', 'lembang', 'dago', 'braga', 'bogor', 'depok', 'bekasi', 'tangerang', 'cirebon', 'garut', 'subang', 'ciwidey',
  'semarang', 'solo', 'surakarta', 'magelang', 'dieng', 'salatiga', 'purwokerto', 'lasem', 'klaten', 'wonogiri',
  'surabaya', 'malang', 'batu', 'bromo', 'ijen', 'banyuwangi', 'pacitan', 'tuban', 'madura', 'jombang', 'kediri', 'probolinggo', 'mojoagung',
  'bali', 'ubud', 'canggu', 'seminyak', 'kuta', 'sanur', 'denpasar', 'jimbaran', 'jatiluwih', 'kintamani', 'bedugul', 'uluwatu', 'tanah lot', 'gianyar', 'tabanan', 'nusapenida', 'nusa penida', 'tegallalang', 'pandawa',
  'lombok', 'gili', 'mandalika', 'senggigi', 'rinjani', 'merese', 'komodo', 'labuan bajo', 'flores', 'kelimutu', 'sumba',
  'medan', 'toba', 'samosir', 'berastagi', 'sibolangit', 'bukit lawang', 'sumatera', 'padang', 'bukittinggi', 'palembang', 'jakabaring', 'bangka', 'belitung', 'pangkalpinang', 'sungailiat', 'lampung', 'aceh', 'sabang', 'jambi', 'riau', 'pekanbaru', 'batam', 'bintan',
  'makassar', 'losari', 'toraja', 'manado', 'bunaken', 'wakatobi', 'minahasa', 'banjarmasin', 'balikpapan', 'pontianak', 'kalimantan', 'derawan', 'raja ampat', 'papua', 'jayapura', 'sentani',
  'warkop', 'warung', 'kedai', 'rumah makan', 'lesehan', 'dapoer', 'omah', 'joglo', 'saung', 'kopi', 'kafe', 'bakmi', 'gudeg', 'rawon', 'pecel', 'soto', 'sate', 'candi', 'curug', 'air terjun', 'pantai', 'danau', 'telaga', 'goa', 'kawah', 'gunung', 'taman nasional',
];

function isStrictlyValidIndonesianVenue(name, rawTitle, sourceCat, category) {
  if (!name || name.length < 4 || name.length > 56) return false;
  if (/\.pdf|\.djvu|\.svg|\.ogv|\.webm|\.wav|\.ogg/i.test(rawTitle)) return false;
  // Reject non-ASCII letters (non-Latin, Nordic ø/å/æ, accents from foreign towns)
  if (/[\u00C0-\u00DF\u00E0-\u00FF\u0100-\u024F\u0370-\u03FF\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0E00-\u0E7F\u3000-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(name + rawTitle) && !/[éè]/i.test(name + rawTitle)) {
    return false;
  }

  const hay = `${name} ${rawTitle} ${sourceCat}`.toLowerCase();
  const titleHay = `${name} ${rawTitle}`.toLowerCase();
  const nameLower = name.toLowerCase();

  const strictReject = [
    // Non-venue / artifacts / generic objects / food plates / comedians / accidents
    'tropenmuseum', 'collectie', 'arsip koleksi', 'cap batik', 'batik sarong', 'adu niu', 'adu zatua',
    'stamp', 'colnect', 'logo', 'icon', 'diagram', 'chart', 'poster', 'flyer', 'brochure', 'banner',
    'dono warkop', 'doni warkop', 'kasino', 'indro', 'warkop dki', 'prambors',
    'attack', 'bombing', 'terror', 'deforestasi', 'abrasi', 'bencana', 'accident', 'crash',
    'unsplash', 'pixabay', 'pexels', '500px photo', 'geograph.org.uk', 'panoramio - dagoxs',
    'cigarette', 'hookah', 'coffee cherry', 'cross section', 'coffee maker', 'coffee grinder',
    'cup of coffee', 'secangkir kopi', 'menyeduh kopi', 'biji kopi', 'sangrai kopi', 'coffee passion',
    'copas', 'kopi-fest', 'ke uni eropa', 'kopi mendunia', 'o!save', 'toast products',
    'cireng di', 'donat j.co', 'donut', 'cheeseburger', 'nasi kotak', 'full set', 'telur and krecek',
    'gulai sotong', 'ayam goreng', 'cooking ', 'pedagang bakmi', 'criollo', 'luwak civet', 'lukaw coffee',
    'cevit cat', 'tester coffee', 'avocado', 'caffe latte', 'sisa air', 'sample biji', 'tari molong',
    'a bowl of', 'meatballs', 'fruit', 'harvesting', 'coffee plantation', 'plantation', 'coffee leaves', 'leaves', 'roasting', 'drying coffee', 'civet', 'musang',
    'akte pendirian', 'asosiasi', 'sertifikat', 'daftar harga', 'menu ', 'waiting', 'knight armor',
    'pawang ular', 'giant eel', 'musholla', 'masjid', 'kantor', 'bandara', 'airport', 'terminal',
    'hospital', 'rsud', 'universitas', 'cemetery', 'makam', 'grave', 'wedding', 'funeral',
    'internet cafe', 'internet café', 'wank internet', 'halte trans', 'empty street', 'street in',
    'p&k apr', '1953 p31', 'former mahkota', 'scooters', 'honda scoopy', 'burung srigunting',
    'bunga kopi', 'clouds over', 'cloudscape', 'foggy morning', 'beach with pebbles', 'salah satu pantai',
    'air adalah', 'p1550', 'dsc', 'pxl', 'img_', 'vid_', '047 ceiling', 'utara pulau madura', '1p5a', 'sf0001',
    'pohon kopi', 'tanaman kopi', 'kebun kopi', 'petani kopi', 'bubuk kopi', 'gelas kopi', 'espresso shot', 'latte art',
    'wikipedia', 'wikimedia', 'wikimania', 'wikipediawan', 'kopdar', 'meetup', 'pelatihan', 'seminar', 'diskusi', 'workshop',
    'collector', 'collectie', 'stamp', 'coin', 'banknote', 'ticket', 'receipt', 'struk', 'nota',
    'stratford upon avon', 'bestanddeelnr', 'black coffee', 'cup of black', 'porcelain cup', 'yellow cup',
    'saucer and spoon', 'coffee cup', 'caffeine', 'birungi', 'uganda', 'new orleans', 'walthamstow',
    'tel aviv', 'lviv', 'nepali', 'ibiza', 'dj shimza', 'heavy cream', 'klang valley', 'vincafe',
    'bakmi jawa chef', 'nasi gudeg', 'makanan khas', 'nikmatnya makan', 'erwin laisuman', 'tilldrop',
    'kedai nasi lontong', 'kopi mentega', 'penjual kopi', 'penjual gudeg', 'bakmi dua', 'kentang goreng',
    'morokop', 'jajanan pasar', 'a warkop', 'a beach near', 'beach mountain', 'beach swing', 'beach in the morning',
    'garis pantai', 'fisherman on', 'flower in lake', 'berdoa di vihara', 'patung buddha',
    'berlibur dengan keluarga', 'bersihnya pantain', 'bersih pantai', 'es kopi susu pangkalpinang',
    'transjakarta', 'flyover', 'brt station', 'prasasti', 'sobremesa', 'con hielo', 'nairobi',
    'lifesaving cafe solo', 'man playing', 'patrick milar live', 'sesi warung kopi', 'll-q33014',
    '041 fountain', '042 goddess', '043 goddess', '043 tree with small candi', '044 kala',
    'mesin jahit koleksi', 'lukisan koleksi', 'foto koleksi', 'eclectus roratus', 'paradisaea apoda',
    'rhyticeros undulatus', 'oriental darter', 'western crowned pigeon', 'broccoli with cheese',
    'kiwi pudding', 'oolong tea being poured', 'fried rice with scallops', 'milkfish', 'carmen ice',
    // Foreign countries & cities
    'malaysia', 'singapore', 'thailand', 'laos', 'vietnam', 'philippines', 'australia',
    'netherlands', 'holland', 'amsterdam', 'rotterdam', 'wamel', 'de zwaan', 'japan', 'tokyo',
    'china', 'taiwan', 'taipei', 'taoyuan', 'luodong', 'qingpu', 'macau', 'senado', 'hong kong',
    'korea', 'seoul', 'london', 'paris', 'berlin', 'uzbekistan', 'binosi', 'greece', 'ipatis',
    'pasir puteh', 'tok bali', 'kelantan', 'penang', 'ipoh', 'johor', 'kuching', 'kuala lumpur',
    'sarawak', 'sabah', 'usj taipan', 'subang jaya', 'manila', 'bangkok', 'phuket', 'chiang mai',
    'hanoi', 'saigon', 'aitape', 'new guinea', 'papua new guinea', 'p.n.g', 'png,',
    'mission beach', 'raw coffee company mission', 'grimm\'s restaurant', 'cristian marino',
    'albasha', '71-408a', 'anhor', 'café \'t', 'cafe cnow', 'suka loka', 'dhammajaya',
    'kongkow',
  ];

  if (strictReject.some((r) => hay.includes(r))) return false;
  if (/^\d{4,}/.test(nameLower) || /\b\d{6,}\b/.test(nameLower)) return false;
  if (/^(0|1|201\d|202\d)/.test(nameLower) && nameLower.split(' ').length < 3) return false;
  if (name.split(' ').length < 2) return false;

  // Must carry strong Indonesian context (via curated Category:* OR actual file title/name)
  const fromIndonesiaCategory =
    sourceCat.startsWith('Category:') &&
    (sourceCat.toLowerCase().includes('indonesia') ||
      sourceCat.toLowerCase().includes('jakarta') ||
      sourceCat.toLowerCase().includes('bali') ||
      sourceCat.toLowerCase().includes('java') ||
      sourceCat.toLowerCase().includes('medan') ||
      sourceCat.toLowerCase().includes('padang') ||
      sourceCat.toLowerCase().includes('semarang') ||
      sourceCat.toLowerCase().includes('bangka') ||
      sourceCat.toLowerCase().includes('jambi') ||
      sourceCat.toLowerCase().includes('lampung') ||
      sourceCat.toLowerCase().includes('ngawi') ||
      sourceCat.toLowerCase().includes('candi') ||
      sourceCat.toLowerCase().includes('warung'));

  const hasIndoTerm = INDONESIAN_CITIES_OR_TERMS.some((t) => titleHay.includes(t));
  if (!fromIndonesiaCategory && !hasIndoTerm) return false;

  if (category === 'cafe') {
    const isCafe = /(kopi|kafe|cafe|café|coffee|koffie|roastery|espresso|warkop|kedai|kurasu|coffeenary|bober|tuku|janji jiwa|kenangan|filosofi|anomali|excelso|j\.co|tekodeko|ngupiday|bataputih|redsoul|tanamera|fore |common grounds|koultoura|giyanti|gordi|pigeonhole|seniman|revolver|sejiwa|kong djie|caramel|aroma|starbucks|maxx|roti'o)/i.test(
      titleHay
    );
    const nameHasCafeSignal = /(kopi|kafe|cafe|café|coffee|koffie|roastery|warkop|kedai|coffeenary|tekodeko|redsoul|tuku|starbucks|janji jiwa|j\.co|anomal|excelso|filosofi|bober|roti'o)/i.test(
      nameLower
    );
    return isCafe && nameHasCafeSignal;
  }

  if (category === 'restoran') {
    const isResto = /(resto|restoran|restaurant|warung|rumah makan|rm |bistro|eatery|dapur|dapoer|saung|joglo|bale|bebek|bakmi|gudeg|soto|sate|bakso|seafood|ikan bakar|tip top|toko oen|batavia|mang engking|kecebong|padang|dining|geprek|penyet|pecel|rawon|lesehan|kampung|ucok durian|depot|sunda)/i.test(
      nameLower
    );
    return isResto && !/pedagang|cooking gudeg|gudeg ayam|gudeg telur|nasi padang$/.test(nameLower);
  }

  // wisata
  const isWisata = /(candi|pantai|beach|air terjun|curug|danau|lake|telaga|kawah|gunung|taman|park|museum|benteng|keraton|istana|kebun|zoo|goa|gua|bukit|puncak|vihara|pura|pulau|island|resort|wisata|sarumpun|semilir|monas|tugu)/i.test(
    nameLower
  );
  return isWisata;
}

function normalizeGroupKey(name) {
  return name
    .toLowerCase()
    .replace(/\b(resto|restoran|restaurant|cafe|café|warung|rumah makan|kedai|pantai|air terjun|candi)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 3)
    .join(' ');
}

async function main() {
  console.log('1) Traversing curated Wikimedia Indonesia categories...');
  const catSources = {
    cafe: [
      'Category:Cafés in Indonesia',
      'Category:Coffeenary Café, Padang',
      'Category:Gedung Tekodeko Koffiehuis',
      'Category:Gedung Redsoul, Semarang',
      'Category:Kong Djie',
      'Category:Warung',
    ],
    restoran: [
      'Category:Restaurants in Indonesia',
      'Category:Restaurants in Bali',
      'Category:Restaurants in Central Java',
      'Category:Restaurants in Jakarta',
      'Category:Restaurants in Medan',
      'Category:Restaurants in Bangka',
      'Category:Restaurants in East Java',
      'Category:Restaurants in Jambi',
      'Category:Restaurants in Lampung',
      'Category:Restaurants in Ngawi',
      'Category:Restaurants in West Java',
      'Category:Restaurants in Surabaya',
      'Category:Restaurants in Yogyakarta',
      'Category:Restaurants in Bandung',
      'Category:Restaurant chains in Indonesia',
      'Category:Warung',
    ],
    wisata: [
      'Category:Beaches of Indonesia',
      'Category:Lakes of Indonesia',
      'Category:National parks of Indonesia',
      'Category:Candi',
      'Category:Waterfalls of Indonesia',
      'Category:Botanical gardens in Indonesia',
      'Category:Zoos in Indonesia',
      'Category:Volcanoes of Indonesia',
      'Category:Museums in Indonesia',
    ],
  };

  const searchQueries = {
    cafe: [
      'Cafe Jakarta',
      'Cafe Bandung',
      'Cafe Yogyakarta',
      'Cafe Surabaya',
      'Cafe Bali',
      'Kafe Bogor',
      'Kafe Solo',
      'Kafe Malang',
      'Kafe Semarang',
      'Kafe Makassar',
      'Kafe Tangerang',
      'Kafe Bekasi',
      'Kafe Depok',
      'Kopi Jakarta',
      'Kopi Bandung',
      'Kopi Jogja',
      'Kopi Malang',
      'Kopi Solo',
      'Kopi Surabaya',
      'Kopi Medan',
      'Kopi Makassar',
      'Kedai Kopi Indonesia',
      'Warung Kopi Indonesia',
      'Roastery Indonesia',
      'Kafe Semarang',
      'Kafe Palembang',
      'Kafe Medan',
      'Kafe Aceh',
      'Kopi Chuseyo',
      'J.CO Donuts Indonesia',
      'Kopi Nako',
      'Fore Coffee',
      'Tanamera Coffee',
      'Kopi Kulo',
      'Point Coffee Indomaret',
      'Warung Kopi Pontianak',
    ],
    restoran: [
      '(intitle:"Restoran" OR intitle:"Rumah Makan") (Jakarta OR Bandung OR Yogyakarta OR Surabaya OR Medan OR Padang OR Makassar OR Bali)',
      '(intitle:"Warung" OR intitle:"Bakmi" OR intitle:"Soto" OR intitle:"Gudeg" OR intitle:"Rawon" OR intitle:"Sate") (Yogyakarta OR Jakarta OR Bandung OR Surabaya OR Solo OR Semarang OR Bali)',
      '(intitle:"Restaurant" OR intitle:"Bistro" OR intitle:"Eatery" OR intitle:"Kitchen") (Bali OR Ubud OR Seminyak OR Jakarta OR Bandung OR Surabaya OR Yogyakarta)',
      '(intitle:"Saung" OR intitle:"Joglo" OR intitle:"Lesehan" OR intitle:"Seafood" OR intitle:"Dapoer" OR intitle:"Dapur") (Indonesia OR Bandung OR Yogyakarta OR Makassar OR Bali OR Jakarta)',
    ],
    wisata: [
      '(intitle:"Air Terjun" OR intitle:"Curug") Indonesia',
      '(intitle:"Pantai" OR intitle:"Tebing" OR intitle:"Bukit" OR intitle:"Kawah") (Indonesia OR Yogyakarta OR Bali OR Lombok OR Malang OR Bandung OR Gunungkidul)',
      '(intitle:"Candi" OR intitle:"Keraton" OR intitle:"Museum" OR intitle:"Benteng") (Indonesia OR Yogyakarta OR Jawa OR Bali OR Jakarta)',
      '(intitle:"Danau" OR intitle:"Telaga" OR intitle:"Taman") (Indonesia OR Sumatera OR Kalimantan OR Sulawesi OR Papua OR Bali OR Jawa)',
    ],
  };

  const prevRaw = fs.existsSync('scripts/wikimedia-raw.json')
    ? JSON.parse(fs.readFileSync('scripts/wikimedia-raw.json', 'utf8'))
    : { wisata: [], restoran: [], cafe: [] };
  const prevCur = fs.existsSync('scripts/curated-venues-clean.json')
    ? JSON.parse(fs.readFileSync('scripts/curated-venues-clean.json', 'utf8'))
    : { wisata: [], restoran: [], cafe: [] };

  const out = {};

  for (const cat of ['cafe', 'restoran', 'wisata']) {
    const merged = new Map();
    // 1. Existing local caches
    for (const item of [...(prevRaw[cat] || []), ...(prevCur[cat] || [])]) {
      if (item?.title && !merged.has(item.title)) {
        merged.set(item.title, { title: item.title, sourceCat: item.sourceCat || '' });
      }
    }
    // 2. Curated Indonesia categories
    for (const rootCat of catSources[cat]) {
      try {
        const items = await fetchCategoryRecursive(rootCat, 2, 220);
        for (const it of items) {
          if (!merged.has(it.title)) merged.set(it.title, it);
        }
      } catch (e) {
        console.warn(`Category ${rootCat} skipped:`, e.message);
      }
    }
    // 3. Targeted parenthesized Indonesian queries
    for (const q of searchQueries[cat]) {
      try {
        const items = await searchFiles(q, 50);
        for (const it of items) {
          if (!merged.has(it.title)) merged.set(it.title, it);
        }
      } catch (e) {
        console.warn(`Search ${q} skipped:`, e.message);
      }
    }

    // Strict clean + dedupe into venue groups
    const groups = new Map();
    for (const item of merged.values()) {
      const clean = cleanPlaceName(item.title);
      if (!isStrictlyValidIndonesianVenue(clean, item.title, item.sourceCat, cat)) continue;
      const key = normalizeGroupKey(clean);
      if (!key || key.length < 3) continue;
      if (!groups.has(key)) {
        groups.set(key, { name: clean, sourceCat: item.sourceCat, files: [] });
      }
      const g = groups.get(key);
      if (!g.files.includes(item.title)) g.files.push(item.title);
    }

    out[cat] = Array.from(groups.values());
    console.log(
      `${cat.toUpperCase()} strictly valid unique Indonesian venues: ${out[cat].length} (sample 12: ${out[cat]
        .slice(0, 12)
        .map((x) => `${x.name}[${x.files.length}]`)
        .join(' | ')})`
    );
  }

  fs.writeFileSync('scripts/clean-indonesia-raw.json', JSON.stringify(out, null, 2), 'utf8');
  console.log('Saved scripts/clean-indonesia-raw.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
