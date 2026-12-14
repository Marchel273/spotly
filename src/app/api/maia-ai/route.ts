import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { CITY_ANCHORS } from '@/lib/geo';
import { getAllPlacesRaw } from '@/lib/server/placesRepo';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import {
  buildCatalogGroundingSnippet,
  buildConversationalResponseLocal,
  detectCategoryFromText,
  detectCityFromText,
  findReferencedPlaces,
  scoreAndFilterPlaces,
} from '@/lib/server/traiResponder';
import type {
  MaiaApiResponse,
  MaiaExtractedFilters,
  Place,
  TraiChatHistoryItem,
  TraiChatMode,
  TraiIntent,
} from '@/types/tripwe';

interface MaiaRequestBody {
  prompt?: string;
  dashboardContext?: string;
  userLocation?: {
    city?: string;
    lat?: number;
    lng?: number;
  };
  tripId?: string;
  history?: TraiChatHistoryItem[];
  mode?: TraiChatMode;
}

interface GeminiStructuredOutput {
  intent?: TraiIntent;
  show_recommendations?: boolean;
  category?: MaiaExtractedFilters['category'];
  city?: string | null;
  mood_tags?: string[];
  facilities?: {
    wifi_required?: boolean | null;
    power_outlets?: boolean | null;
    outdoor?: boolean | null;
    kids_area?: boolean | null;
    group_size?: number | null;
  };
  max_budget_per_person?: number | null;
  assistant_reply?: string;
  follow_up_suggestions?: string[];
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    intent: {
      type: Type.STRING,
      enum: ['chat', 'recommend', 'itinerary_plan', 'place_detail'],
    },
    show_recommendations: { type: Type.BOOLEAN },
    category: {
      type: Type.STRING,
      enum: ['wisata', 'restoran', 'cafe', 'all'],
    },
    city: { type: Type.STRING, nullable: true },
    mood_tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    facilities: {
      type: Type.OBJECT,
      properties: {
        wifi_required: { type: Type.BOOLEAN, nullable: true },
        power_outlets: { type: Type.BOOLEAN, nullable: true },
        outdoor: { type: Type.BOOLEAN, nullable: true },
        kids_area: { type: Type.BOOLEAN, nullable: true },
        group_size: { type: Type.INTEGER, nullable: true },
      },
    },
    max_budget_per_person: { type: Type.NUMBER, nullable: true },
    assistant_reply: { type: Type.STRING },
    follow_up_suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'intent',
    'show_recommendations',
    'category',
    'mood_tags',
    'facilities',
    'assistant_reply',
    'follow_up_suggestions',
  ],
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeHistory(rawHistory: unknown): TraiChatHistoryItem[] {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned: TraiChatHistoryItem[] = [];
  for (const entry of rawHistory.slice(-12)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<TraiChatHistoryItem>;
    const role = item.role === 'assistant' ? 'assistant' : item.role === 'user' ? 'user' : null;
    const content = typeof item.content === 'string' ? item.content.trim() : '';
    if (!role || !content) continue;
    cleaned.push({
      role,
      content: content.slice(0, 2000),
      mentionedPlaceSlugs: Array.isArray(item.mentionedPlaceSlugs)
        ? item.mentionedPlaceSlugs.filter((s): s is string => typeof s === 'string').slice(0, 6)
        : undefined,
    });
  }
  return cleaned;
}

function buildPlaceGroundingDetails(places: Place[]): string {
  if (places.length === 0) return '';
  return places
    .slice(0, 3)
    .map((p) => {
      const menus = p.menu_highlights
        ?.slice(0, 5)
        .map((m) => (m.price ? `${m.name} (${m.price})` : m.name))
        .join(', ');
      const facs = [
        p.facilities?.wifi ? 'Wi-Fi cepat' : null,
        p.facilities?.power_outlets ? 'Banyak colokan' : null,
        p.facilities?.outdoor ? 'Outdoor nyaman' : null,
        p.facilities?.kids_area ? 'Area keluarga/anak' : null,
        p.facilities?.group_table ? 'Meja rombongan' : null,
        p.facilities?.open_24h ? '24 jam' : null,
      ]
        .filter(Boolean)
        .join(', ');

      return [
        `• Nama: ${p.name} (${p.category}, ${p.city}, ${p.province})`,
        `  Rating: ${p.rating}/5 (${p.review_count} ulasan) | Estimasi biaya: Rp ${p.price_per_person.toLocaleString('id-ID')}/orang`,
        `  Jam buka: ${p.opening_hours} | Alamat: ${p.address}`,
        p.why_visit && p.why_visit.length > 0
          ? `  Kenapa layak dikunjungi: ${p.why_visit.slice(0, 3).join('; ')}`
          : `  Deskripsi: ${p.description}`,
        facs ? `  Fasilitas: ${facs}` : null,
        menus ? `  Menu/Highlight: ${menus}` : null,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');
}

function isExplicitNoImagesRequest(prompt: string): boolean {
  return /\b(jangan\s+(kirim|muncul|tampil|kasih)\s+(foto|gambar|kartu)|tanpa\s+(foto|gambar|kartu)|ngobrol\s+(aja|saja)|chat\s+(aja|saja)|teks\s+(aja|saja))\b/i.test(
    prompt
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MaiaRequestBody;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (!prompt) {
      return NextResponse.json(
        { error: 'Pesan atau prompt tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const dashboardContext = body.dashboardContext || 'liburan';
    const rawCity = body.userLocation?.city;
    const anchorCity =
      rawCity && rawCity !== 'Semua Kota' && CITY_ANCHORS[rawCity] ? rawCity : 'Yogyakarta';
    const anchor = CITY_ANCHORS[anchorCity] ?? CITY_ANCHORS.Yogyakarta;
    const userLat = typeof body.userLocation?.lat === 'number' ? body.userLocation.lat : anchor.lat;
    const userLng = typeof body.userLocation?.lng === 'number' ? body.userLocation.lng : anchor.lng;
    const history = normalizeHistory(body.history);
    const mode: TraiChatMode =
      body.mode === 'chat_only' || body.mode === 'recommend' ? body.mode : 'smart';

    const placesPool = await getAllPlacesRaw();
    const detectedCity = detectCityFromText(prompt) ?? detectCityFromText(history.map((h) => h.content).join(' '));
    const detectedCategory = detectCategoryFromText(prompt, dashboardContext);
    const referencedPlaces = findReferencedPlaces(prompt, history, placesPool);

    let finalResponse: MaiaApiResponse | null = null;
    const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
    const hasRealGeminiKey =
      apiKey.length > 10 &&
      !apiKey.includes('your_google_gemini') &&
      !apiKey.includes('YOUR_GEMINI_API_KEY');

    if (hasRealGeminiKey) {
      const ai = new GoogleGenAI({ apiKey });
      const catalogOverview = buildCatalogGroundingSnippet(
        placesPool,
        detectedCity ?? (rawCity && rawCity !== 'Semua Kota' ? rawCity : null),
        detectedCategory
      );
      const referencedDetails = buildPlaceGroundingDetails(referencedPlaces);

      const systemInstruction = [
        'Kamu adalah TRAI, asisten perjalanan & teman ngobrol AI di spotly (platform wisata, restoran, dan kafe Indonesia).',
        'ATURAN PERCAKAPAN & FORMAT RINGKAS:',
        '1. Kamu BISA mengobrol secara natural dan ramah dalam Bahasa Indonesia.',
        '2. JANGAN menulis paragraf panjang! Buat balasan super ringkas agar cepat dibaca: 1 baris pembuka pendek (maks 10 kata) lalu LIST POIN KE BAWAH memakai awalan "1." atau "•" (maksimal 8–12 kata per poin).',
        '3. JANGAN memaksakan kartu rekomendasi foto pada setiap balasan! Jika user sekadar menyapa, curhat, bertanya tips umum, itinerary teks, detail tempat yang sudah dibahas, atau bilang "ngobrol aja / jangan kirim gambar", set show_recommendations = false.',
        '4. Jika Mode Chat = "chat_only", WAJIB set show_recommendations = false.',
        '5. Jika Mode Chat = "recommend", user menekan tombol Cari pada search bar, sehingga WAJIB set show_recommendations = true dan intent = "recommend".',
        '6. Dalam Mode Chat = "smart", set show_recommendations = true HANYA jika user memang sedang meminta daftar rekomendasi tempat baru.',
        '7. Jika menyusun itinerary narasi, gunakan judul singkat (**Day 1**) dan poin jam ke bawah memakai data katalog nyata.',
        '8. Berikan 2–3 follow_up_suggestions singkat (maksimal 6 kata tiap chip).',
      ].join('\n');

      const geminiContents = [
        ...history.map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content }],
        })),
        {
          role: 'user',
          parts: [
            {
              text: [
                `[Dashboard: ${dashboardContext} | Mode Chat: ${mode} | Lokasi Anchor: ${anchorCity}]`,
                referencedDetails ? `Detail tempat yang disebut di obrolan:\n${referencedDetails}` : '',
                catalogOverview ? `Ringkasan katalog spotly relevan:\n${catalogOverview}` : '',
                `Pesan terbaru user: ${prompt}`,
              ]
                .filter(Boolean)
                .join('\n\n'),
            },
          ],
        },
      ];

      const candidateModels: Array<'gemini-3.8-flash' | 'gemini-2.5-flash'> = [
        'gemini-3.8-flash',
        'gemini-2.5-flash',
      ];

      for (const modelName of candidateModels) {
        try {
          const result = await ai.models.generateContent({
            model: modelName,
            contents: geminiContents,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: RESPONSE_SCHEMA,
              temperature: 0.7,
            },
          });

          const rawText = result.text;
          if (!rawText) continue;

          const parsed = JSON.parse(rawText) as GeminiStructuredOutput;
          const explicitNoImg = isExplicitNoImagesRequest(prompt);
          const intent: TraiIntent =
            mode === 'recommend'
              ? 'recommend'
              : mode === 'chat_only' || explicitNoImg
                ? 'chat'
                : parsed.intent || 'chat';

          const showRecommendations =
            mode === 'chat_only' || explicitNoImg
              ? false
              : mode === 'recommend'
                ? true
                : Boolean(parsed.show_recommendations);

          const extractedFilters: MaiaExtractedFilters = {
            category: parsed.category || detectedCategory || 'all',
            city: parsed.city ?? detectedCity ?? null,
            mood_tags: Array.isArray(parsed.mood_tags) ? parsed.mood_tags : [],
            facilities: {
              wifi_required: parsed.facilities?.wifi_required ?? undefined,
              power_outlets: parsed.facilities?.power_outlets ?? undefined,
              outdoor: parsed.facilities?.outdoor ?? undefined,
              kids_area: parsed.facilities?.kids_area ?? undefined,
              group_size: parsed.facilities?.group_size ?? undefined,
            },
            max_budget_per_person:
              typeof parsed.max_budget_per_person === 'number'
                ? parsed.max_budget_per_person
                : null,
            assistant_reply:
              parsed.assistant_reply?.trim() ||
              'Siap! Ceritakan aja rencana atau mood kamu, nanti TRAI bantu obrolin.',
            intent,
            show_recommendations: showRecommendations,
          };

          let recommendations: Place[] = [];
          if (showRecommendations) {
            if (intent === 'place_detail' && referencedPlaces.length > 0) {
              recommendations = referencedPlaces.slice(0, 3);
            } else {
              recommendations = scoreAndFilterPlaces(
                placesPool,
                extractedFilters,
                userLat,
                userLng
              ).slice(0, 6);
              if (recommendations.length === 0) {
                recommendations = scoreAndFilterPlaces(
                  placesPool,
                  { ...extractedFilters, city: null, max_budget_per_person: null },
                  userLat,
                  userLng
                ).slice(0, 6);
              }
            }
          }

          finalResponse = {
            reply: extractedFilters.assistant_reply,
            filters: extractedFilters,
            recommendations,
            powered_by: modelName,
            intent,
            followUpSuggestions: Array.isArray(parsed.follow_up_suggestions)
              ? parsed.follow_up_suggestions.slice(0, 3)
              : undefined,
          };
          break;
        } catch {
          // Try fallback Gemini model or local responder
        }
      }
    }

    if (!finalResponse) {
      const localResult = buildConversationalResponseLocal({
        prompt,
        history,
        placesPool,
        dashboardContext,
        anchorCity,
        userLat,
        userLng,
        mode,
      });

      let recommendations: Place[] = [];
      if (localResult.showRecommendations) {
        if (localResult.intent === 'place_detail' && localResult.focusedPlaces.length > 0) {
          recommendations = localResult.focusedPlaces.slice(0, 3);
        } else {
          recommendations = scoreAndFilterPlaces(
            placesPool,
            localResult.filters,
            userLat,
            userLng
          ).slice(0, 6);
          if (recommendations.length === 0) {
            recommendations = scoreAndFilterPlaces(
              placesPool,
              { ...localResult.filters, city: null, max_budget_per_person: null },
              userLat,
              userLng
            ).slice(0, 6);
          }
        }
      }

      finalResponse = {
        reply: localResult.filters.assistant_reply,
        filters: localResult.filters,
        recommendations,
        powered_by: 'maia-local-matcher',
        intent: localResult.intent,
        followUpSuggestions: localResult.followUpSuggestions,
      };
    }

    // Non-blocking Supabase log
    try {
      const supabase = await getSupabaseServerClient();
      if (supabase) {
        const matchedUuids = finalResponse.recommendations
          .map((p) => p.id)
          .filter((id) => UUID_REGEX.test(id));
        const validTripId = body.tripId && UUID_REGEX.test(body.tripId) ? body.tripId : null;

        await supabase.from('ai_mood_logs').insert({
          trip_id: validTripId,
          dashboard_context: dashboardContext,
          prompt,
          extracted_filters: finalResponse.filters,
          matched_place_ids: matchedUuids,
          assistant_reply: finalResponse.reply,
        });
      }
    } catch {
      // Logging failure must never break TRAI response
    }

    return NextResponse.json(finalResponse);
  } catch {
    return NextResponse.json(
      { error: 'Terjadi gangguan sementara saat memproses obrolan TRAI.' },
      { status: 500 }
    );
  }
}
