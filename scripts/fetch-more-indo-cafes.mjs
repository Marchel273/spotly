import fs from 'node:fs';

const HEADERS = {
  'User-Agent': 'TripWeCafeFinder/1.0 (https://tripwe.local; contact@tripwe.local)',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchCommons(q, limit = 50) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: q,
      srnamespace: '6',
      srlimit: String(limit),
      format: 'json',
      origin: '*',
    });
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status === 429) {
      await sleep(1600 * (attempt + 1));
      continue;
    }
    const text = await res.text();
    if (text.startsWith('You are making too many')) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    const data = JSON.parse(text);
    return (data.query?.search || []).map((r) => ({ title: r.title, sourceCat: `search:${q}` }));
  }
  return [];
}

// Search also id.wikipedia articles for Indonesian cafes/kedai kopi/warung kopi and grab pageimages
async function fetchCategoryMembers(cat) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      list: 'categorymembers',
      cmtitle: cat,
      cmtype: 'subcat|file',
      cmlimit: '200',
      format: 'json',
      origin: '*',
    });
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return [];
  const data = await res.json();
  return data.query?.categorymembers || [];
}

const QUERIES = [
  'Kopi Kenangan',
  'Janji Jiwa',
  'Fore Coffee',
  'Kopi Tuku',
  'Anomali Coffee',
  'Maxx Coffee',
  'Excelso Indonesia',
  'Tanamera Coffee',
  'Filosofi Kopi',
  'Kopi Nako',
  'Tomoro Coffee',
  'Point Coffee',
  'Flash Coffee Indonesia',
  'Seniman Coffee',
  'Kong Djie',
  'Kedai kopi Jakarta',
  'Kedai kopi Bandung',
  'Kedai kopi Yogyakarta',
  'Kedai kopi Surabaya',
  'Kedai kopi Medan',
  'Kedai kopi Aceh',
  'Kedai kopi Semarang',
  'Kedai kopi Malang',
  'Kedai kopi Pontianak',
  'Kedai kopi Palembang',
  'Warung kopi Indonesia',
  'Warkop Surabaya',
  'Warkop Makassar',
  'Warkop Medan',
  'Warkop Jakarta',
  'Warkop Bandung',
  'Cafe Jakarta Selatan',
  'Cafe Jakarta Pusat',
  'Cafe Bandung',
  'Cafe Yogyakarta',
  'Cafe Sleman',
  'Cafe Semarang',
  'Cafe Solo',
  'Cafe Surabaya',
  'Cafe Malang',
  'Cafe Ubud',
  'Cafe Canggu',
  'Cafe Seminyak',
  'Cafe Makassar',
  'Cafe Medan',
  'Cafe Bogor',
  'Coffee shop Jakarta',
  'Coffee shop Bandung',
  'Coffee shop Yogyakarta',
  'Coffee shop Bali',
  'Coffee shop Surabaya',
  'Kafe Jakarta',
  'Kafe Bandung',
  'Kafe Yogyakarta',
  'Kafe Surabaya',
  'Kafe Malang',
  'Kafe Medan',
  'Starbucks Jakarta',
  'Starbucks Bandung',
  'Starbucks Bali',
  'Starbucks Surabaya',
  'Starbucks Yogyakarta',
  'Roastery Jakarta',
  'Roastery Bandung',
  'Roastery Yogyakarta',
  'Roastery Bali',
];

async function run() {
  const existing = JSON.parse(fs.readFileSync('scripts/wikimedia-raw.json', 'utf8'));
  const seen = new Set((existing.cafe || []).map((x) => x.title));
  const collected = [...(existing.cafe || [])];

  // Check Cafés in Indonesia subcategories deeper too
  for (const cat of [
    'Category:Cafés in Indonesia',
    'Category:Interiors of cafés in Indonesia',
    'Category:Sidewalk cafés in Indonesia',
    'Category:Coffeehouses and cafés in Bali',
    'Category:Coffeehouses and cafés in Jakarta',
    'Category:Starbucks in Indonesia',
    'Category:J.CO Donuts',
    'Category:Kopi',
  ]) {
    const members = await fetchCategoryMembers(cat);
    await sleep(220);
    for (const m of members) {
      if (m.ns === 6 && !seen.has(m.title)) {
        seen.add(m.title);
        collected.push({ title: m.title, sourceCat: cat });
      }
    }
  }

  for (const q of QUERIES) {
    const items = await searchCommons(q, 50);
    await sleep(220);
    for (const it of items) {
      if (!seen.has(it.title)) {
        seen.add(it.title);
        collected.push(it);
      }
    }
  }

  existing.cafe = collected;
  fs.writeFileSync('scripts/wikimedia-raw.json', JSON.stringify(existing, null, 2), 'utf8');
  console.log(`Updated wikimedia-raw.json cafe entries: ${collected.length}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
