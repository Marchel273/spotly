import { NextRequest, NextResponse } from 'next/server';
import { getServerGroupPoll, mutateServerGroupPoll } from '@/lib/server/tripsRepo';
import type { Place } from '@/types/tripwe';

export async function GET() {
  try {
    const poll = await getServerGroupPoll();
    return NextResponse.json({ poll });
  } catch (err) {
    console.error('GET /api/polls error:', err);
    return NextResponse.json({ error: 'Gagal memuat data voting.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action: 'add_option' | 'toggle_vote';
      place?: Place;
      addedBy?: string;
      optionId?: string;
      voterToken?: string;
      voterName?: string;
    };

    const poll = await mutateServerGroupPoll({
      type: body.action,
      place: body.place,
      addedBy: body.addedBy,
      optionId: body.optionId,
      voterToken: body.voterToken,
      voterName: body.voterName,
    });

    return NextResponse.json({ poll });
  } catch (err) {
    console.error('POST /api/polls error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui voting grup.' }, { status: 500 });
  }
}
