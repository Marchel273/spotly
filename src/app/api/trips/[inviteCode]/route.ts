import { NextRequest, NextResponse } from 'next/server';
import { generateDaysBetween } from '@/lib/format';
import {
  addPlaceToServerTrip,
  getOrCreateServerTrip,
  saveServerTrip,
} from '@/lib/server/tripsRepo';
import type { ItineraryItem, Place } from '@/types/tripwe';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ inviteCode: string }> }
) {
  try {
    const { inviteCode } = await context.params;
    const trip = await getOrCreateServerTrip(inviteCode);
    return NextResponse.json({ trip });
  } catch (err) {
    console.error('GET /api/trips/[inviteCode] error:', err);
    return NextResponse.json({ error: 'Gagal memuat workspace trip.' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ inviteCode: string }> }
) {
  try {
    const { inviteCode } = await context.params;
    const body = (await request.json()) as {
      action?: 'create_trip' | 'add_place' | 'toggle_vote' | 'add_comment' | 'join_guest';
      title?: string;
      destination_city?: string;
      start_date?: string;
      end_date?: string;
      place?: Place;
      nickname?: string;
      guest_token?: string;
      itemId?: string;
      commentBody?: string;
    };

    if (body.action === 'add_place' && body.place) {
      const trip = await addPlaceToServerTrip(
        inviteCode,
        body.place,
        body.nickname || 'Marchelino',
        body.guest_token || 'guest-marchelino'
      );
      return NextResponse.json({ trip });
    }

    const trip = await getOrCreateServerTrip(inviteCode, {
      title: body.title,
      destination_city: body.destination_city,
      start_date: body.start_date,
      end_date: body.end_date,
      nickname: body.nickname,
      guest_token: body.guest_token,
    });

    if (body.action === 'toggle_vote' && body.itemId) {
      const token = body.guest_token || 'guest-marchelino';
      const name = body.nickname || 'Marchelino';
      const updated = await saveServerTrip({
        ...trip,
        items: trip.items.map((item) => {
          if (item.id !== body.itemId) return item;
          const hasVoted = item.votes.some((v) => v.voter_token === token);
          return {
            ...item,
            votes: hasVoted
              ? item.votes.filter((v) => v.voter_token !== token)
              : [...item.votes, { voter_token: token, voter_name: name }],
          };
        }),
      });
      return NextResponse.json({ trip: updated });
    }

    if (body.action === 'add_comment' && body.itemId && body.commentBody?.trim()) {
      const updated = await saveServerTrip({
        ...trip,
        items: trip.items.map((item) =>
          item.id === body.itemId
            ? {
                ...item,
                comments: [
                  ...item.comments,
                  {
                    id: crypto.randomUUID(),
                    author_token: body.guest_token || 'guest-marchelino',
                    author_name: body.nickname || 'Marchelino',
                    body: body.commentBody!.trim(),
                    created_at: new Date().toISOString(),
                  },
                ],
              }
            : item
        ),
      });
      return NextResponse.json({ trip: updated });
    }

    if (body.action === 'join_guest' && body.nickname) {
      const token = body.guest_token || `guest-${Date.now().toString(36)}`;
      const exists = trip.members.some((m) => m.guest_token === token);
      const colors = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899'];
      const updated = await saveServerTrip({
        ...trip,
        members: exists
          ? trip.members.map((m) =>
              m.guest_token === token ? { ...m, nickname: body.nickname! } : m
            )
          : [
              ...trip.members,
              {
                id: crypto.randomUUID(),
                trip_id: trip.id,
                guest_token: token,
                nickname: body.nickname,
                avatar_color: colors[trip.members.length % colors.length],
                role: 'editor',
                joined_at: new Date().toISOString(),
              },
            ],
      });
      return NextResponse.json({ trip: updated });
    }

    return NextResponse.json({ trip });
  } catch (err) {
    console.error('POST /api/trips/[inviteCode] error:', err);
    return NextResponse.json({ error: 'Gagal memproses operasi trip.' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ inviteCode: string }> }
) {
  try {
    const { inviteCode } = await context.params;
    const body = (await request.json()) as {
      title?: string;
      start_date?: string;
      end_date?: string;
      destination_city?: string;
      items?: ItineraryItem[];
    };

    const trip = await getOrCreateServerTrip(inviteCode);
    const start = body.start_date ?? trip.start_date;
    const end = body.end_date ?? trip.end_date;
    const daysChanged = body.start_date !== undefined || body.end_date !== undefined;

    const updated = await saveServerTrip({
      ...trip,
      title: body.title ?? trip.title,
      destination_city: body.destination_city ?? trip.destination_city,
      start_date: start,
      end_date: end,
      days: daysChanged ? generateDaysBetween(start, end, trip.id) : trip.days,
      items: body.items ?? trip.items,
    });

    return NextResponse.json({ trip: updated });
  } catch (err) {
    console.error('PATCH /api/trips/[inviteCode] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui trip.' }, { status: 500 });
  }
}
