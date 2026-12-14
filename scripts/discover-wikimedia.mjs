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
  throw new Error('Rate limited after retries');
}

async function getCategoryFiles(categoryTitle, maxFiles = 200, depth = 1) {
  const files = [];
  const visitedCats = new Set();

  async function walk(cat, currentDepth) {
    if (visitedCats.has(cat) || files.length >= maxFiles) return;
    visitedCats.add(cat);
    let cmcontinue = undefined;
    do {
      const params = {
        action: 'query',
        list: 'categorymembers',
        cmtitle: cat,
        cmtype: currentDepth > 0 ? 'subcat|file' : 'file',
        cmlimit: '100',
      };
      if (cmcontinue) params.cmcontinue = cmcontinue;
      const data = await commonsApi(params);
      await sleep(160);
      const members = data.query?.categorymembers || [];
      const subcats = [];
      for (const m of members) {
        if (m.ns === 6) {
          files.push({ title: m.title, sourceCat: cat });
          if (files.length >= maxFiles) break;
        } else if (m.ns === 14 && currentDepth > 0) {
          subcats.push(m.title);
        }
      }
      for (const sub of subcats) {
        if (files.length >= maxFiles) break;
        await walk(sub, currentDepth - 1);
      }
      cmcontinue = data.continue?.cmcontinue;
    } while (cmcontinue && files.length < maxFiles);
  }

  await walk(categoryTitle, depth);
  return files;
}

async function searchCommonsFiles(query, limit = 50) {
  const data = await commonsApi({
    action: 'query',
    list: 'search',
    srsearch: query,
    srnamespace: '6',
    srlimit: String(limit),
  });
  await sleep(180);
  return (data.query?.search || []).map((x) => ({ title: x.title, sourceCat: `search:${query}` }));
}

function isCleanPhotoFilename(title) {
  const lower = title.toLowerCase();
  if (!/\.(jpg|jpeg|png|webp)$/.test(lower)) return false;
  const badPatterns = [
    'stamp',
    'colnect',
    'logo',
    'icon',
    'map',
    'flag',
    'svg',
    'diagram',
    'chart',
    'poster',
    'flyer',
    'ticket',
    'receipt',
    'menu',
    'qr',
    'screenshot',
    'portrait',
    'wedding',
    'graduation',
    'funeral',
    'grave',
    'cemetery',
    'rotterdam',
    'amsterdam',
    'singapore',
    'malaysia',
    'thailand',
    'laos',
    'japan',
    'china',
    'australia',
    'netherlands',
    'london',
    'paris',
    'berlin',
    'hamburg',
    'new york',
    'taiwan',
    'korea',
    'philippines',
    'vietnam',
    'india',
    'france',
  ];
  return !badPatterns.some((b) => lower.includes(b));
}

async function run() {
  console.log('Collecting WISATA...');
  const wisataRaw = [];
  for (const cat of [
    ['Category:Visitor attractions in Indonesia', 140, 1],
    ['Category:Beaches of Indonesia', 90, 1],
    ['Category:Lakes of Indonesia', 80, 1],
    ['Category:Hindu temples in Indonesia', 60, 1],
    ['Category:Buddhist temples in Indonesia', 40, 1],
    ['Category:Waterfalls in Indonesia', 80, 1],
    ['Category:National parks of Indonesia', 60, 1],
    ['Category:Caves of Indonesia', 50, 1],
    ['Category:Museums in Indonesia', 60, 1],
  ]) {
    const res = await getCategoryFiles(cat[0], cat[1], cat[2]);
    wisataRaw.push(...res);
  }
  const wisataClean = wisataRaw.filter((f) => isCleanPhotoFilename(f.title));

  console.log('Collecting RESTORAN...');
  const restoRaw = [];
  for (const cat of [
    ['Category:Restaurants in Jakarta', 60, 1],
    ['Category:Restaurants in Bali', 80, 1],
    ['Category:Restaurants in Yogyakarta', 40, 1],
    ['Category:Restaurants in Central Java', 40, 1],
    ['Category:Restaurants in West Java', 40, 1],
    ['Category:Restaurants in East Java', 40, 1],
    ['Category:Restaurants in Medan', 30, 1],
    ['Category:Restaurants in West Sumatra', 30, 1],
    ['Category:Restaurants in South Sumatra', 20, 1],
    ['Category:Restaurants in Lampung', 20, 1],
    ['Category:Restaurants in Bangka', 20, 1],
    ['Category:Restaurants in Jambi', 20, 1],
    ['Category:Restaurants in Indonesia', 80, 1],
  ]) {
    const res = await getCategoryFiles(cat[0], cat[1], cat[2]);
    restoRaw.push(...res);
  }
  for (const q of [
    'Warung Yogyakarta OR Bandung OR Jakarta OR Bali',
    'Restoran Padang OR Makassar OR Medan OR Semarang',
    'Rumah Makan Indonesia',
    'Seafood restaurant Makassar OR Bali OR Jakarta',
    'Bakmi Jawa OR Gudeg OR Soto restaurant Indonesia',
  ]) {
    restoRaw.push(...(await searchCommonsFiles(q, 45)));
  }
  const restoClean = restoRaw.filter((f) => isCleanPhotoFilename(f.title));

  console.log('Collecting CAFE...');
  const cafeRaw = [];
  for (const cat of [
    ['Category:Cafés in Indonesia', 100, 1],
    ['Category:Coffee houses in Indonesia', 40, 1],
    ['Category:Interiors of cafés in Indonesia', 20, 0],
    ['Category:Sidewalk cafés in Indonesia', 20, 0],
  ]) {
    const res = await getCategoryFiles(cat[0], cat[1], cat[2]);
    cafeRaw.push(...res);
  }
  for (const q of [
    'Kedai Kopi Indonesia',
    'Warung Kopi Indonesia',
    'Coffee shop Jakarta',
    'Coffee shop Bandung',
    'Coffee shop Yogyakarta',
    'Coffee shop Bali',
    'Cafe Semarang OR Surabaya OR Malang',
    'Cafe Medan OR Makassar OR Padang',
    'Kopi Kenangan OR Janji Jiwa OR Kopi Tuku OR Filosofi Kopi',
    'Kafe Bogor OR Solo OR Aceh',
  ]) {
    cafeRaw.push(...(await searchCommonsFiles(q, 45)));
  }
  const cafeClean = cafeRaw.filter((f) => isCleanPhotoFilename(f.title));

  const dedupe = (arr) => {
    const m = new Map();
    for (const item of arr) {
      if (!m.has(item.title)) m.set(item.title, item);
    }
    return Array.from(m.values());
  };

  const out = {
    wisata: dedupe(wisataClean),
    restoran: dedupe(restoClean),
    cafe: dedupe(cafeClean),
  };

  console.log({
    wisata: out.wisata.length,
    restoran: out.restoran.length,
    cafe: out.cafe.length,
  });

  fs.mkdirSync(path.join(process.cwd(), 'scripts'), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), 'scripts', 'wikimedia-raw.json'),
    JSON.stringify(out, null, 2)
  );
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
