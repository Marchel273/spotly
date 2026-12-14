import { NextRequest, NextResponse } from 'next/server';
import { getAllPlacesRaw, updateServerPlace } from '@/lib/server/placesRepo';
import type { MonitoringStatus, PopularityTier } from '@/types/tripwe';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const all = await getAllPlacesRaw();
    const found = all.find((p) => p.id === id || p.slug === id);
    if (!found) {
      return NextResponse.json({ error: 'Tempat tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ place: found });
  } catch (err) {
    console.error('GET /api/places/[id] error:', err);
    return NextResponse.json({ error: 'Gagal memuat detail tempat.' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      monitoring_status?: MonitoringStatus;
      popularity_tier?: PopularityTier;
      popularity_score?: number;
      gallery_images?: string[];
      add_gallery_image?: string;
      is_newly_opened?: boolean;
      status_badge?: string | null;
    };

    const all = await getAllPlacesRaw();
    const existing = all.find((p) => p.id === id || p.slug === id);
    if (!existing) {
      return NextResponse.json({ error: 'Tempat tidak ditemukan.' }, { status: 404 });
    }

    let gallery_images = body.gallery_images;
    if (body.add_gallery_image?.trim()) {
      const currentGallery = existing.gallery_images ?? [existing.image_url];
      gallery_images = Array.from(new Set([...currentGallery, body.add_gallery_image.trim()]));
    }

    const updated = await updateServerPlace(id, {
      monitoring_status: body.monitoring_status,
      popularity_tier: body.popularity_tier,
      popularity_score: body.popularity_score,
      gallery_images,
      is_newly_opened: body.is_newly_opened,
      status_badge: body.status_badge,
    });

    return NextResponse.json({ place: updated });
  } catch (err) {
    console.error('PATCH /api/places/[id] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui status monitoring.' }, { status: 500 });
  }
}
