import { NextRequest, NextResponse } from 'next/server';
import { createServerPlace, getMonitoringSummary, queryPlaces } from '@/lib/server/placesRepo';
import type { MonitoringStatus, PlaceCategory, PopularityTier } from '@/types/tripwe';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const category = (sp.get('category') || 'all') as PlaceCategory | 'all';
    const popularity = (sp.get('popularity') || 'all') as PopularityTier | 'all';
    const status = (sp.get('status') || 'all') as MonitoringStatus | 'all';
    const city = sp.get('city') || undefined;
    const mood = sp.get('mood') || undefined;
    const search = sp.get('search') || undefined;
    const maxBudget = sp.get('maxBudget') ? Number(sp.get('maxBudget')) : null;
    const userLat = sp.get('userLat') ? Number(sp.get('userLat')) : undefined;
    const userLng = sp.get('userLng') ? Number(sp.get('userLng')) : undefined;
    const maxDistanceMeters = sp.get('maxDistanceMeters')
      ? Number(sp.get('maxDistanceMeters'))
      : undefined;

    const [result, summary] = await Promise.all([
      queryPlaces({
        category,
        popularity,
        status,
        city,
        mood,
        search,
        maxBudget,
        userLat,
        userLng,
        maxDistanceMeters,
        newlyOpened: sp.get('newlyOpened') === 'true',
        wifi: sp.get('wifi') === 'true',
        powerOutlets: sp.get('powerOutlets') === 'true',
        outdoor: sp.get('outdoor') === 'true',
        open24h: sp.get('open24h') === 'true',
        kidsArea: sp.get('kidsArea') === 'true',
        groupTable: sp.get('groupTable') === 'true',
        sortBy: (sp.get('sortBy') as
          | 'distance'
          | 'rating'
          | 'popularity_desc'
          | 'popularity_asc'
          | 'newest'
          | null) ?? undefined,
        page: sp.get('page') ? Number(sp.get('page')) : 1,
        limit: sp.get('limit') ? Number(sp.get('limit')) : 24,
      }),
      getMonitoringSummary(),
    ]);

    return NextResponse.json({
      ...result,
      summary,
    });
  } catch (err) {
    console.error('GET /api/places error:', err);
    return NextResponse.json({ error: 'Gagal memuat daftar tempat.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Parameters<typeof createServerPlace>[0];
    if (!body?.name?.trim()) {
      return NextResponse.json({ error: 'Nama tempat wajib diisi.' }, { status: 400 });
    }
    const created = await createServerPlace(body);
    return NextResponse.json({ place: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/places error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan tempat baru.' }, { status: 500 });
  }
}
