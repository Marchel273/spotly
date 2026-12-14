import { NextResponse } from 'next/server';
import { getMonitoringSummary, queryPlaces } from '@/lib/server/placesRepo';

export async function GET() {
  try {
    const [summary, highlights] = await Promise.all([
      getMonitoringSummary(),
      queryPlaces({ category: 'all', limit: 15, sortBy: 'newest' }),
    ]);

    return NextResponse.json({
      summary,
      recent_spots: highlights.places,
    });
  } catch (err) {
    console.error('GET /api/monitoring error:', err);
    return NextResponse.json({ error: 'Gagal memuat ringkasan monitoring.' }, { status: 500 });
  }
}
