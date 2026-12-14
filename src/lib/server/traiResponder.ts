import { CITY_ANCHORS, haversineDistanceMeters } from '@/lib/geo';
import type {
  MaiaExtractedFilters,
  Place,
  TraiChatHistoryItem,
  TraiChatMode,
  TraiIntent,
} from '@/types/tripwe';

export const KNOWN_CITIES = [
  'Yogyakarta',
  'Bandung',
  'Puncak',
  'Bogor',
  'Jakarta',
  'Makassar',
  'Medan',
  'Ubud',
  'Malang',
  'Semarang',
  'Lombok',
  'Palembang',
  'Balikpapan',
  'Padang',
  'Sabang',
  'Merauke',
];

export interface ConversationalPlanResult {
  filters: MaiaExtractedFilters;
  intent: TraiIntent;
  showRecommendations: boolean;
  followUpSuggestions: string[];
  focusedPlaces: Place[];
}

function formatIdr(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function detectCityFromText(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\b(jogja|yogyakarta|sleman|kotabaru|prawirotaman|kaliurang|bantul)\b/i.test(lower)) {
    return 'Yogyakarta';
  }
  if (/\b(bandung|lembang|dago|ciwidey|rancabali|cikole|braga|ciumbuleuit|punclut|setiabudi)\b/i.test(lower)) {
    return 'Bandung';
  }
  if (/\b(puncak|cisarua|cipanas|megamendung|ciloto|cibodas|taman safari|pacet|pancawati)\b/i.test(lower)) {
    return 'Puncak';
  }
  if (/\b(bogor|sentul|gunung pancar|leuwi hejo|rancamaya|dramaga|taman kencana|pajajaran|suryakencana)\b/i.test(lower)) {
    return 'Bogor';
  }
  if (/\b(jakarta|menteng|senopati|kemang|scbd|pik)\b/i.test(lower)) return 'Jakarta';
  if (/\b(makassar|losari)\b/i.test(lower)) return 'Makassar';
  if (/\b(medan|toba|samosir)\b/i.test(lower)) return 'Medan';
  if (/\b(ubud|bali)\b/i.test(lower)) return 'Ubud';
  if (/\b(malang|batu)\b/i.test(lower)) return 'Malang';
  if (/\b(semarang|ungaran)\b/i.test(lower)) return 'Semarang';
  if (/\b(lombok|senggigi|kuta mandalika)\b/i.test(lower)) return 'Lombok';
  if (/\b(palembang|ampera)\b/i.test(lower)) return 'Palembang';
  if (/\b(balikpapan)\b/i.test(lower)) return 'Balikpapan';
  if (/\b(padang|bukittinggi)\b/i.test(lower)) return 'Padang';
  if (/\b(sabang|aceh)\b/i.test(lower)) return 'Sabang';
  if (/\b(merauke|papua)\b/i.test(lower)) return 'Merauke';
  return null;
}

export function detectCategoryFromText(
  text: string,
  fallback?: string
): MaiaExtractedFilters['category'] {
  const lower = text.toLowerCase();
  if (/\b(kafe|cafe|kopi|ngopi|wfc|colokan|wifi|pastry|roastery|24 jam|warkop)\b/i.test(lower)) {
    return 'cafe';
  }
  if (/\b(resto|restoran|makan|kuliner|dinner|lunch|makan malam|makan siang|koi|seafood|sunda|steak|sate)\b/i.test(lower)) {
    return 'restoran';
  }
  if (/\b(wisata|liburan|hotel|resort|glamping|rekreasi|candi|pantai|danau|gunung|curug|waterpark|taman safari|kawah)\b/i.test(lower)) {
    return 'wisata';
  }
  if (fallback === 'restoran') return 'restoran';
  if (fallback === 'cafe') return 'cafe';
  if (fallback === 'liburan') return 'wisata';
  return 'all';
}

export function extractBasicFilters(
  prompt: string,
  history: TraiChatHistoryItem[],
  dashboardContext?: string
): MaiaExtractedFilters {
  const lower = prompt.toLowerCase();
  const prevUserText = history
    .filter((h) => h.role === 'user')
    .slice(-3)
    .map((h) => h.content)
    .join(' ');
  const combinedHistory = `${prevUserText} ${prompt}`;

  let category = detectCategoryFromText(prompt);
  if (category === 'all') {
    category = detectCategoryFromText(prevUserText, dashboardContext);
  }

  let city = detectCityFromText(prompt);
  if (!city) {
    // Only inherit city on short follow-ups ("kalau yang murah?", "menu nya apa?")
    const isShortFollowup =
      prompt.split(/\s+/).length <= 12 ||
      /\b(di sana|disana|situ|lebih murah|lebih dekat|yang lain|rekomendasi lagi|jam buka|ada wifi|menu)\b/i.test(
        lower
      );
    if (isShortFollowup) {
      for (let i = history.length - 1; i >= 0; i -= 1) {
        const detected = detectCityFromText(history[i].content);
        if (detected) {
          city = detected;
          break;
        }
      }
    }
  }

  const moodDict = [
    'tenang',
    'wfc',
    'adem',
    'keluarga',
    'sunset',
    'santai',
    'fokus',
    'healing',
    'estetik',
    'grup',
    'alam',
    'budaya',
    'romantis',
    'kopi',
    'klasik',
    'murah',
  ];
  const mood_tags = moodDict.filter((m) => combinedHistory.toLowerCase().includes(m));
  if (lower.includes('anak') && !mood_tags.includes('keluarga')) mood_tags.push('keluarga');
  if ((lower.includes('sejuk') || lower.includes('dingin')) && !mood_tags.includes('adem')) {
    mood_tags.push('adem');
  }
  if ((lower.includes('kerja') || lower.includes('nugas')) && !mood_tags.includes('wfc')) {
    mood_tags.push('wfc');
  }

  const facilities: MaiaExtractedFilters['facilities'] = {};
  if (/\b(wifi|wi-fi|internet|wfc|kerja|laptop)\b/i.test(lower)) facilities.wifi_required = true;
  if (/\b(colokan|listrik|socket|charger)\b/i.test(lower)) facilities.power_outlets = true;
  if (/\b(outdoor|taman|alam|pinus|koi|sawah|rooftop)\b/i.test(lower)) facilities.outdoor = true;
  if (/\b(anak|keluarga|kids|family)\b/i.test(lower)) facilities.kids_area = true;

  const groupMatch = lower.match(/(\d+)\s*(orang|org|pax|teman)/);
  if (groupMatch) {
    facilities.group_size = Number(groupMatch[1]);
  }

  let max_budget_per_person: number | null = null;
  const rbMatch = lower.match(/(\d+)\s*(rb|ribu|k)\b/i);
  const jtMatch = lower.match(/(\d+)\s*(jt|juta)\b/i);
  const fullMatch = lower.match(/rp\s*([\d.]+)/i);
  if (jtMatch) {
    max_budget_per_person = Number(jtMatch[1]) * 1_000_000;
  } else if (rbMatch) {
    max_budget_per_person = Number(rbMatch[1]) * 1000;
  } else if (fullMatch) {
    const cleaned = Number(fullMatch[1].replace(/\./g, ''));
    if (!Number.isNaN(cleaned) && cleaned > 0) max_budget_per_person = cleaned;
  } else if (/\b(lebih murah|budget ketat|hemat|tanggal tua|miring)\b/i.test(lower)) {
    max_budget_per_person = 50000;
  }

  return {
    category,
    city,
    mood_tags,
    facilities,
    max_budget_per_person,
    assistant_reply: '',
  };
}

export function findReferencedPlaces(
  prompt: string,
  history: TraiChatHistoryItem[],
  placesPool: Place[]
): Place[] {
  const normalizedPrompt = prompt.toLowerCase().replace(/[^\w\s]/g, ' ');
  const tokens = normalizedPrompt.split(/\s+/).filter((t) => t.length >= 4);

  // First check exact slug hints carried in recent conversation
  const mentionedSlugs: string[] = [];
  for (let i = history.length - 1; i >= Math.max(0, history.length - 4); i -= 1) {
    for (const s of history[i].mentionedPlaceSlugs ?? []) {
      if (!mentionedSlugs.includes(s)) mentionedSlugs.push(s);
    }
  }

  const directMatches: Array<{ place: Place; score: number }> = [];
  for (const place of placesPool) {
    const nameLow = place.name.toLowerCase();
    const cleanedName = nameLow.replace(/\([^)]*\)/g, '').trim();
    if (cleanedName.length >= 6 && normalizedPrompt.includes(cleanedName)) {
      directMatches.push({ place, score: 100 });
      continue;
    }
    const nameWords = cleanedName
      .split(/[^a-z0-9]+/)
      .filter(
        (w) =>
          w.length >= 4 &&
          !['coffee', 'cafe', 'kopi', 'resto', 'restoran', 'bandung', 'bogor', 'puncak', 'hotel', 'resort', 'taman', 'wisata', 'kitchen', 'space', 'eatery'].includes(w)
      );
    if (nameWords.length >= 2) {
      const hits = nameWords.filter((w) => tokens.includes(w)).length;
      if (hits >= 2 || (hits === 1 && nameWords.length === 1)) {
        directMatches.push({ place, score: 50 + hits * 15 });
      }
    } else if (nameWords.length === 1 && tokens.includes(nameWords[0])) {
      directMatches.push({ place, score: 55 });
    }
  }

  if (directMatches.length > 0) {
    directMatches.sort((a, b) => b.score - a.score || b.place.rating - a.place.rating);
    return directMatches.slice(0, 3).map((m) => m.place);
  }

  // If follow-up asks about "di situ / tempat tadi / nomor 1 / menunya / jam buka", look up prior turn places
  const asksAboutPriorPlace =
    /\b(di situ|disitu|tempat itu|tempat tadi|kesana|ke sana|menunya|menu favorit|harga menu|jam buka|buka jam|colokan|wifi|layak|alamat|lokasi tepatnya|parkir)\b/i.test(
      prompt
    ) || /\b(pertama|nomor 1|kedua|nomor 2|ketiga|nomor 3)\b/i.test(prompt);

  if (asksAboutPriorPlace && mentionedSlugs.length > 0) {
    const picked: Place[] = [];
    if (/\b(kedua|nomor 2)\b/i.test(prompt) && mentionedSlugs[1]) {
      const match = placesPool.find((p) => p.slug === mentionedSlugs[1]);
      if (match) return [match];
    }
    if (/\b(ketiga|nomor 3)\b/i.test(prompt) && mentionedSlugs[2]) {
      const match = placesPool.find((p) => p.slug === mentionedSlugs[2]);
      if (match) return [match];
    }
    for (const slug of mentionedSlugs) {
      const match = placesPool.find((p) => p.slug === slug);
      if (match) picked.push(match);
    }
    return picked.slice(0, 3);
  }

  return [];
}

export function classifyUserIntent(
  prompt: string,
  referencedPlaces: Place[],
  mode: TraiChatMode = 'smart'
): { intent: TraiIntent; wantsNoImages: boolean; explicitlyWantsCards: boolean } {
  const lower = prompt.toLowerCase().trim();

  const wantsNoImages =
    mode === 'chat_only' ||
    /\b(jangan kirim gambar|tanpa gambar|tanpa foto|ngobrol aja|ngobrol saja|teks aja|text only|gak usah gambar|ga usah gambar|jangan munculin kartu|chat aja)\b/i.test(
      lower
    );

  const explicitlyWantsCards =
    mode === 'recommend' ||
    /\b(tunjukin gambar|tampilkan foto|kasih foto|liat foto|tunjukin kartu|carikan|cariin|rekomendasiin|rekomendasikan|kasih pilihan tempat|kasih daftar cafe|daftar resto|daftar wisata)\b/i.test(
      lower
    );

  // Greetings, casual small talk, mood / meta feedback about TRAI
  const isGreetingOrChitchat =
    /^(hai|halo|hi|hello|hey|p|pagi|siang|sore|malam|assalamualaikum|permisi|tes|test)[\s!?.]*$/i.test(
      lower
    ) ||
    /\b(apa kabar|siapa kamu|siapa nama kamu|kamu siapa|kamu bisa apa|bisa ngapain|makasih|terima kasih|thank you|thanks|oke sip|mantap|keren|lucu|capek kerja|lagi bosen|lagi gabut|curhat|ajak ngobrol|ngobrol dong|ngobrol yuk|ngobrol santai|diskusi santai|cerita dong|cerita tentang|bingung pilih)\b/i.test(
      lower
    ) ||
    /\b(jangan ngirim gambar|kok ngirim gambar|gambar mulu|foto mulu)\b/i.test(lower);

  if (isGreetingOrChitchat && !explicitlyWantsCards) {
    return { intent: 'chat', wantsNoImages: true, explicitlyWantsCards: false };
  }

  // Itinerary or multi-day planning request
  if (
    /\b(itinerary|rundown|jadwal|susun rencana|rencana perjalanan|trip \d+ hari|\d+ hari \d+ malam|seharian di|dari pagi sampai malam|rute jalan)\b/i.test(
      lower
    )
  ) {
    return {
      intent: 'itinerary_plan',
      wantsNoImages: wantsNoImages || !explicitlyWantsCards,
      explicitlyWantsCards,
    };
  }

  // Detail / Q&A about a specific place already mentioned or named
  if (
    referencedPlaces.length > 0 &&
    /\b(menu|jam buka|tutup jam|alamat|lokasi|wifi|colokan|parkir|layak|worth|gimana|review|ulasan|berapa harga|mahal|cocok|rute)\b/i.test(
      lower
    )
  ) {
    return {
      intent: 'place_detail',
      wantsNoImages: wantsNoImages || !explicitlyWantsCards,
      explicitlyWantsCards,
    };
  }

  // General Indonesian travel Q&A (traffic, ganjil-genap, weather, comparisons, budgets, tips)
  const isTravelAdviceQnA =
    /\b(macet|ganjil genap|ganjil-genap|jalur alternatif|cuaca|hujan|dingin|kapan waktu|jam berapa|mending ke|bagusan mana|perbedaan|tips|budget berapa|habis berapa|ongkos|bawa baju|aman gak|ramai gak)\b/i.test(
      lower
    ) && !explicitlyWantsCards;

  if (isTravelAdviceQnA) {
    return { intent: 'chat', wantsNoImages: true, explicitlyWantsCards: false };
  }

  // Explicit place discovery or recommendation request
  const isRecommendationQuery =
    explicitlyWantsCards ||
    /\b(cari|rekomendasi|spot|wisata|tempat|cafe|kafe|coffee|resto|restoran|kuliner|makan|hotel|resort|glamping|wfc|nongkrong)\b/i.test(
      lower
    );

  if (isRecommendationQuery) {
    return {
      intent: 'recommend',
      wantsNoImages,
      explicitlyWantsCards,
    };
  }

  // Default any open conversational remark to pure friendly chat
  return { intent: 'chat', wantsNoImages: true, explicitlyWantsCards: false };
}

export function scoreAndFilterPlaces(
  allPlaces: Place[],
  filters: MaiaExtractedFilters,
  userLat: number,
  userLng: number
): Place[] {
  const scored = allPlaces.map((place) => {
    let score = 85;
    let matches = true;

    if (filters.category !== 'all') {
      if (place.category === filters.category) score += 5;
      else matches = false;
    } else {
      score += 3;
    }

    if (filters.city) {
      if (place.city.toLowerCase() === filters.city.toLowerCase()) {
        score += 7;
      } else {
        score -= 12;
        matches = false;
      }
    }

    if (filters.mood_tags.length > 0) {
      const bag = `${place.mood_tags.join(' ')} ${place.description} ${(place.best_for || []).join(' ')}`.toLowerCase();
      const overlap = filters.mood_tags.filter((tag) => bag.includes(tag.toLowerCase()));
      score += Math.min(8, overlap.length * 3);
    } else {
      score += 2;
    }

    if (filters.facilities.wifi_required && place.facilities.wifi) score += 3;
    if (filters.facilities.power_outlets && place.facilities.power_outlets) score += 3;
    if (filters.facilities.outdoor && place.facilities.outdoor) score += 3;
    if (filters.facilities.kids_area && place.facilities.kids_area) score += 3;

    if (filters.max_budget_per_person && filters.max_budget_per_person > 0) {
      if (place.price_per_person <= filters.max_budget_per_person) {
        score += 4;
      } else {
        score -= 9;
      }
    }

    // Slightly favor richly curated places with why_visit and 4 gallery images
    if (place.why_visit && place.why_visit.length >= 3) score += 2;

    const bounded = Math.max(85, Math.min(99, score));
    return {
      place: {
        ...place,
        distance_meters: haversineDistanceMeters(userLat, userLng, place.lat, place.lng),
        mood_match_percentage: bounded,
      },
      matches,
      score: bounded,
    };
  });

  const strictMatched = scored
    .filter((item) => item.matches)
    .sort((a, b) => b.score - a.score || b.place.rating - a.place.rating);

  const pool =
    strictMatched.length > 0 ? strictMatched : scored.sort((a, b) => b.score - a.score);

  return pool.slice(0, 6).map((item) => item.place);
}

function summarizeHighlight(place: Place): string {
  const raw = (place.why_visit?.[0] || place.description || '').trim();
  const firstClause = raw.split(/[.;!?\n]/)[0].trim();
  return firstClause.length > 56 ? `${firstClause.slice(0, 53).trim()}...` : firstClause;
}

function buildPlaceDetailReply(prompt: string, places: Place[]): string {
  const target = places[0];
  const lower = prompt.toLowerCase();
  const lines: string[] = [];

  lines.push(
    `Info singkat **${target.name}** (${target.city} • ★${target.rating.toFixed(1)}):`
  );
  lines.push(`• **Alamat:** ${target.address}`);
  lines.push(
    `• **Jam & Biaya:** ${target.opening_hours} • ±${formatIdr(target.price_per_person)}/org`
  );

  const facParts: string[] = [];
  if (target.facilities.wifi) {
    facParts.push(`Wi-Fi ${target.facilities.wifi_mbps ? `${target.facilities.wifi_mbps} Mbps` : 'ada'}`);
  }
  if (target.facilities.power_outlets) facParts.push('banyak colokan');
  if (target.facilities.outdoor) facParts.push('outdoor');
  if (target.facilities.open_24h) facParts.push('24 jam');
  if (target.facilities.ac) facParts.push('AC');
  if (target.facilities.parking) facParts.push('parkir');
  if (facParts.length > 0) {
    lines.push(`• **Fasilitas:** ${facParts.join(', ')}`);
  }

  if (
    (/\b(menu|makan|minum|kopi|pesan|rekomendasi menu)\b/i.test(lower) || !/\b(jam|wifi)\b/i.test(lower)) &&
    target.menu_highlights &&
    target.menu_highlights.length > 0
  ) {
    const menus = target.menu_highlights
      .slice(0, 3)
      .map((m) => (m.price ? `${m.name} (${m.price})` : m.name))
      .join(', ');
    lines.push(`• **Menu Favorit:** ${menus}`);
  }

  if (target.why_visit && target.why_visit.length > 0) {
    lines.push(`• **Daya Tarik:** ${summarizeHighlight(target)}`);
  }

  if (places.length > 1) {
    lines.push(
      `Opsi pembanding: **${places[1].name}** (★${places[1].rating.toFixed(1)} • ${formatIdr(places[1].price_per_person)}/org).`
    );
  }

  return lines.join('\n');
}

function buildItineraryPlanReply(
  prompt: string,
  city: string,
  placesPool: Place[]
): { reply: string; focusedPlaces: Place[] } {
  const daysMatch = prompt.match(/(\d+)\s*hari/i);
  const numDays = Math.min(3, Math.max(1, daysMatch ? Number(daysMatch[1]) : 2));

  const cityPool = placesPool.filter((p) => p.city.toLowerCase() === city.toLowerCase());
  const wisatas = cityPool
    .filter((p) => p.category === 'wisata')
    .sort((a, b) => b.rating - a.rating);
  const cafes = cityPool
    .filter((p) => p.category === 'cafe')
    .sort((a, b) => b.rating - a.rating);
  const restos = cityPool
    .filter((p) => p.category === 'restoran')
    .sort((a, b) => b.rating - a.rating);

  const lines: string[] = [
    `Draf itinerary ringkas ${numDays} hari di **${city}**:`,
  ];
  const focused: Place[] = [];
  let estPerPersonTotal = 0;

  for (let d = 0; d < numDays; d += 1) {
    const morning = wisatas[d * 2] ?? wisatas[0];
    const cafeStop = cafes[d] ?? cafes[0];
    const lunchOrAfternoon = wisatas[d * 2 + 1] ?? wisatas[d];
    const dinner = restos[d] ?? restos[0];

    lines.push(`\n**Day ${d + 1} — Rute ${city}**`);
    if (morning) {
      focused.push(morning);
      estPerPersonTotal += morning.price_per_person;
      lines.push(
        `• **08:30** — ${morning.name} (${formatIdr(morning.price_per_person)}/org)`
      );
    }
    if (cafeStop) {
      focused.push(cafeStop);
      estPerPersonTotal += cafeStop.price_per_person;
      lines.push(
        `• **13:00** — Ngopi di ${cafeStop.name} (±${formatIdr(cafeStop.price_per_person)})`
      );
    }
    if (lunchOrAfternoon && lunchOrAfternoon.id !== morning?.id) {
      focused.push(lunchOrAfternoon);
      lines.push(`• **16:00** — Golden hour di ${lunchOrAfternoon.name}`);
    }
    if (dinner) {
      focused.push(dinner);
      estPerPersonTotal += dinner.price_per_person;
      lines.push(
        `• **19:00** — Makan malam di ${dinner.name} (${formatIdr(dinner.price_per_person)}/org)`
      );
    }
  }

  lines.push(
    `\nEstimasi utama: **${formatIdr(Math.round(estPerPersonTotal / numDays))}/org/hari**. Mau versi lebih santai atau hemat?`
  );

  return { reply: lines.join('\n'), focusedPlaces: focused.slice(0, 6) };
}

function buildConversationalQnAReply(prompt: string, activeCity: string | null): {
  reply: string;
  followUps: string[];
} {
  const lower = prompt.toLowerCase();

  // Feedback directly mentioning "jangan kirim gambar" / conversational preference
  if (/\b(jangan ngirim gambar|kok ngirim gambar|gambar mulu|foto mulu|ngobrol aja|teks aja|tanpa gambar)\b/i.test(lower)) {
    return {
      reply: [
        'Siap! Sekarang kita fokus ngobrol pakai list teks ringkas aja:',
        '• **Curhat & ide trip:** Bebas tanya rekomendasi kota atau suasana',
        '• **Tips rute & budget:** Info jam anti-macet dan estimasi patungan',
        '• **Tanpa foto:** Kartu tempat cuma muncul kalau kamu minta',
      ].join('\n'),
      followUps: [
        'Mending Bandung, Puncak, atau Bogor?',
        'Itinerary Bandung 2 hari dalam teks aja',
        'Tips hindari macet jalur Puncak',
      ],
    };
  }

  // Greetings
  if (/^(hai|halo|hi|hello|hey|p|pagi|siang|sore|malam|assalamualaikum|permisi)/i.test(lower) && prompt.split(/\s+/).length <= 5) {
    return {
      reply: [
        'Halo! Aku **TRAI**, siap diajak ngobrol apa aja soal jalan-jalan:',
        '• **Pilih tujuan:** Bandingin suasana Bandung, Bogor, atau Puncak',
        '• **Atur jadwal & biaya:** Hitung budget hemat sampai patungan grup',
        '• **Cari spot pas:** Kafe WFC tenang, resto keluarga, atau wisata alam',
      ].join('\n'),
      followUps: [
        'Lagi bingung pilih Bandung vs Puncak',
        'Bantu hitungkan budget liburan 2 hari',
        'Ceritakan kafe view pinus paling adem',
      ],
    };
  }

  // Who is TRAI / capabilities
  if (/\b(siapa kamu|kamu siapa|siapa nama|kamu bisa apa|bisa ngapain|apa kabar)\b/i.test(lower)) {
    return {
      reply: [
        'Kabarku baik! Aku **TRAI**, asisten & teman ngobrol di spotly:',
        '• **Diskusi santai:** Bandingin kota & ide healing tanpa banjir foto',
        '• **Info rute & jam:** Tips anti-macet weekend dan cuaca dataran tinggi',
        '• **Cek detail tempat:** Jam buka, fasilitas Wi-Fi/colokan, sampai menu favorit',
      ].join('\n'),
      followUps: [
        'Bantu bikin jadwal ke Bandung 2 hari',
        'Tips anti macet ke Puncak saat weekend',
        'Rekomendasi area ngopi paling adem di Bogor',
      ],
    };
  }

  // Thanks / closing
  if (/\b(makasih|terima kasih|thank you|thanks|oke sip|mantap|sip)\b/i.test(lower) && prompt.split(/\s+/).length <= 6) {
    return {
      reply: [
        'Sama-sama! Kalau masih mau lanjut ngobrol, tinggal pilih:',
        '• **Cek rute harian** biar perjalanan makin efisien',
        '• **Hitung budget patungan** bareng grup di Workspace',
        '• **Tanya spot spesifik** soal menu atau jam bukanya',
      ].join('\n'),
      followUps: [
        'Susunkan jadwal Bogor seharian',
        'Cek spot kuliner malam Bandung',
        'Tips cari kafe tenang buat WFC',
      ],
    };
  }

  // Tired / stressed / bored
  if (/\b(capek kerja|stres|penat|bosen|gabut|burnout|butuh healing|curhat)\b/i.test(lower)) {
    return {
      reply: [
        'Lagi butuh *short escape* biar pikiran plong? Pilih yang paling cocok sekarang:',
        '• **Ngopi tenang:** Kafe di tengah hutan pinus Bandung Utara',
        '• **Suara sungai:** Tempat santai sejuk di area Puncak atau Sentul',
        '• **Staycation dekat:** Vila/hotel adem di Ciumbuleuit atau Bogor',
      ].join('\n'),
      followUps: [
        'Pilih denger suara sungai di Puncak',
        'Pengen ngopi tenang di Bandung Utara',
        'Yang dekat aja dari Jakarta, di Bogor',
      ],
    };
  }

  // Puncak traffic / ganjil-genap / timing
  if (/\b(puncak|cisarua|cipanas|megamendung)\b/i.test(lower) && /\b(macet|ganjil|jam berapa|rute|alternatif|kapan)\b/i.test(lower)) {
    return {
      reply: [
        'Tips anti-macet jalur **Puncak** saat akhir pekan:',
        '• **Naik pagi:** Masuk tol Simpang Gadog sebelum **06.30 WIB**',
        '• **Ganjil-Genap:** Berlaku Jumat siang hingga Minggu sore',
        '• **Jalur alternatif:** Pilih Megamendung, Pancawati, atau Sentul Selatan',
        '• **Jam pulang:** Turun sebelum **13.00 WIB** atau sekalian malam',
      ].join('\n'),
      followUps: [
        'Sebutkan kafe di jalur alternatif Megamendung',
        'Buat rencana Puncak berangkat pagi',
        'Gimana kalau pindah ke Bogor Kota saja?',
      ],
    };
  }

  // Comparing Bandung vs Puncak vs Bogor
  if (/\b(mending|bagusan mana|banding|bandung.*puncak|puncak.*bandung|bogor.*bandung)\b/i.test(lower)) {
    return {
      reply: [
        'Perbandingan cepat biar gampang milih:',
        '• **Puncak (1–2 hari):** Kebun teh berkabut & kafe sungai — berangkat pagi',
        '• **Bogor & Sentul (1 hari):** Anti-ribet via tol, banyak kafe *glasshouse*',
        '• **Bandung (2–3 hari):** Paling lengkap — roastery kopi, heritage Braga, resort Lembang',
      ].join('\n'),
      followUps: [
        'Berangkat dari Jakarta naik kereta ke Bandung',
        'Berangkat naik mobil bareng 4 orang ke Bogor',
        'Cuma punya waktu sehari di Puncak',
      ],
    };
  }

  // Budget conversation
  if (/\b(budget|ongkos|biaya|habis berapa|patungan)\b/i.test(lower)) {
    const cityLabel = activeCity || 'Bandung / Puncak / Bogor';
    return {
      reply: [
        `Patokan budget harian trip ke **${cityLabel}**:`,
        '• **Hemat (Rp 120rb–200rb/org):** Kedai kopi lokal & wisata alam terjangkau',
        '• **Nyaman (Rp 250rb–450rb/org):** Kafe *specialty*, wisata utama & resto keluarga',
        '• **Patungan Grup:** Pakai toggle *Individual vs Shared* di Workspace spotly',
      ].join('\n'),
      followUps: [
        'Rekomendasi tempat hemat di bawah 50rb',
        'Buatkan contoh rincian 2 hari Bandung',
        'Cara pakai fitur Workspace patungan',
      ],
    };
  }

  // Weather / rainy season question
  if (/\b(hujan|cuaca|gerimis|dingin|jaket)\b/i.test(lower)) {
    return {
      reply: [
        'Antisipasi cuaca sore di Bogor, Puncak & Bandung:',
        '• **Jam 08:00–13:00:** Utamakan aktivitas *outdoor* & spot alam dulu',
        '• **Jam 14:00 ke atas:** Pindah ke kafe *indoor*/kaca yang hangat',
        '• **Perlengkapan:** Siapkan jaket tipis & payung lipat di tas',
      ].join('\n'),
      followUps: [
        'Cari kafe indoor nyaman kalau hujan di Bogor',
        'Kafe hangat di Bandung buat sore hujan',
        'Aktivitas dalam ruangan di Bandung',
      ],
    };
  }

  // Fallback friendly conversation (no image cards dumped)
  return {
    reply: [
      `Biar obrolannya makin pas${activeCity ? ` di sekitar **${activeCity}**` : ''}, boleh kasih tahu sedikit:`,
      '• **Kota tujuan:** Bandung, Bogor, Puncak, Yogyakarta, atau kota lain?',
      '• **Suasana:** Tenang buat kerja/WFC, healing alam, atau kuliner keluarga?',
      '• **Kisaran budget:** Hemat, standar nyaman, atau bebas?',
    ].join('\n'),
    followUps: [
      'Lagi cari kafe tenang buat kerja di Bandung',
      'Mau makan malam grup di Bogor sekitar 100rb',
      'Susunkan rencana liburan Puncak 2 hari',
    ],
  };
}

export function buildConversationalResponseLocal(params: {
  prompt: string;
  history: TraiChatHistoryItem[];
  placesPool: Place[];
  dashboardContext?: string;
  anchorCity: string;
  userLat: number;
  userLng: number;
  mode?: TraiChatMode;
}): ConversationalPlanResult {
  const {
    prompt,
    history,
    placesPool,
    dashboardContext,
    anchorCity,
    userLat,
    userLng,
    mode = 'smart',
  } = params;

  const referencedPlaces = findReferencedPlaces(prompt, history, placesPool);
  const { intent, wantsNoImages, explicitlyWantsCards } = classifyUserIntent(
    prompt,
    referencedPlaces,
    mode
  );
  const filters = extractBasicFilters(prompt, history, dashboardContext);

  if (intent === 'place_detail' && referencedPlaces.length > 0) {
    const reply = buildPlaceDetailReply(prompt, referencedPlaces);
    filters.assistant_reply = reply;
    filters.intent = 'place_detail';
    filters.show_recommendations = explicitlyWantsCards && !wantsNoImages;
    filters.city = referencedPlaces[0].city;
    filters.category = referencedPlaces[0].category;
    return {
      filters,
      intent: 'place_detail',
      showRecommendations: Boolean(filters.show_recommendations),
      followUpSuggestions: [
        `Ada tempat lain di ${referencedPlaces[0].city} yang lebih murah?`,
        `Susunkan jadwal sekeliling ${referencedPlaces[0].name}`,
        'Tampilkan kartu tempatnya dong',
      ],
      focusedPlaces: referencedPlaces.map((p) => ({
        ...p,
        distance_meters: haversineDistanceMeters(userLat, userLng, p.lat, p.lng),
        mood_match_percentage: 98,
      })),
    };
  }

  if (intent === 'itinerary_plan') {
    const planCity = filters.city || anchorCity || 'Bandung';
    const plan = buildItineraryPlanReply(prompt, planCity, placesPool);
    filters.city = planCity;
    filters.intent = 'itinerary_plan';
    filters.assistant_reply = plan.reply;
    filters.show_recommendations = explicitlyWantsCards && !wantsNoImages;
    return {
      filters,
      intent: 'itinerary_plan',
      showRecommendations: Boolean(filters.show_recommendations),
      followUpSuggestions: [
        `Ubah itinerary ${planCity} ini ke versi hemat`,
        `Ceritakan detail kafe di ${planCity} tadi`,
        'Tampilkan kartu tempat untuk masuk Workspace',
      ],
      focusedPlaces: plan.focusedPlaces.map((p) => ({
        ...p,
        distance_meters: haversineDistanceMeters(userLat, userLng, p.lat, p.lng),
        mood_match_percentage: 96,
      })),
    };
  }

  if (intent === 'chat') {
    const activeCity = filters.city;
    const conv = buildConversationalQnAReply(prompt, activeCity);
    filters.intent = 'chat';
    filters.assistant_reply = conv.reply;
    filters.show_recommendations = false;
    return {
      filters,
      intent: 'chat',
      showRecommendations: false,
      followUpSuggestions: conv.followUps,
      focusedPlaces: [],
    };
  }

  // Recommendation mode: write natural helpful conversational breakdown naming the top 3 picks
  const matched = scoreAndFilterPlaces(placesPool, filters, userLat, userLng);
  const top3 = matched.slice(0, 3);
  const cityText = filters.city ? `di **${filters.city}**` : 'pilihan terbaik untukmu';
  const moodNote =
    filters.mood_tags.length > 0
      ? ` bernuansa ${filters.mood_tags.slice(0, 3).join(', ')}`
      : '';
  const budgetNote = filters.max_budget_per_person
    ? ` dengan kisaran hemat di bawah ${formatIdr(filters.max_budget_per_person)}/orang`
    : '';

  const bullets = top3
    .map((p, idx) => {
      return `${idx + 1}. **${p.name}** (${p.city} • ★${p.rating.toFixed(1)} • ${formatIdr(p.price_per_person)}/org) — ${summarizeHighlight(p)}`;
    })
    .join('\n');

  const showRecs = mode === 'recommend' || !wantsNoImages;
  const catLabel =
    filters.category === 'all' ? 'tempat' : filters.category === 'cafe' ? 'kafe' : filters.category;
  const reply = [
    `Top ${top3.length} ${catLabel} ${cityText}${moodNote}${budgetNote}:`,
    bullets,
  ].join('\n');

  filters.intent = 'recommend';
  filters.assistant_reply = reply;
  filters.show_recommendations = showRecs;

  const firstPlaceName = top3[0]?.name.split('(')[0].trim();
  return {
    filters,
    intent: 'recommend',
    showRecommendations: showRecs,
    followUpSuggestions: [
      firstPlaceName ? `Ceritakan menu & jam buka ${firstPlaceName}` : 'Yang lebih murah lagi ada?',
      'Susunkan itinerary seharian pakai tempat di atas',
      wantsNoImages ? 'Tampilkan kartu foto tempatnya' : 'Ngobrol aja bahas rutenya',
    ],
    focusedPlaces: matched,
  };
}

export function buildCatalogGroundingSnippet(
  placesPool: Place[],
  city: string | null,
  category: MaiaExtractedFilters['category']
): string {
  const pool = placesPool
    .filter((p) => (city ? p.city.toLowerCase() === city.toLowerCase() : true))
    .filter((p) => (category !== 'all' ? p.category === category : true))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 12);

  return pool
    .map(
      (p) =>
        `- ${p.name} [${p.category}, ${p.city}, ★${p.rating}, Rp${p.price_per_person}, buka ${p.opening_hours || '08-22'}]: ${(p.why_visit?.[0] || p.description).slice(0, 110)}`
    )
    .join('\n');
}

export function getCityCoords(cityName?: string | null): { lat: number; lng: number } {
  if (cityName && CITY_ANCHORS[cityName]) return CITY_ANCHORS[cityName];
  return CITY_ANCHORS.Yogyakarta;
}
