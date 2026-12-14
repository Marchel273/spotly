import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_GROUP_POLL, DEFAULT_TRIP_WORKSPACE } from '@/data/seedPlaces';
import { generateDaysBetween } from '@/lib/format';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import type { GroupPoll, ItineraryItem, Place, TripWorkspaceData } from '@/types/tripwe';

const DATA_DIR = path.join(process.cwd(), '.data');
const TRIPS_PATH = path.join(DATA_DIR, 'trips.json');
const POLLS_PATH = path.join(DATA_DIR, 'polls.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath: string, data: unknown) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export async function getServerGroupPoll(): Promise<GroupPoll> {
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    try {
      const { data: pollRow } = await supabase
        .from('group_polls')
        .select('*')
        .eq('slug', 'voting-makan-malam-grup')
        .maybeSingle();
      if (pollRow) {
        const [{ data: optRows }, { data: voteRows }] = await Promise.all([
          supabase.from('poll_options').select('*').eq('poll_id', pollRow.id).order('created_at'),
          supabase.from('poll_votes').select('*').eq('poll_id', pollRow.id),
        ]);
        if (optRows) {
          return {
            id: pollRow.id,
            slug: pollRow.slug,
            title: pollRow.title,
            category: pollRow.category,
            is_active: pollRow.is_active,
            options: optRows.map((o) => {
              const snap = (o.place_snapshot as Partial<Place> | null) ?? {};
              const voters = (voteRows ?? [])
                .filter((v) => v.option_id === o.id)
                .map((v) => ({ voter_token: v.voter_token, voter_name: v.voter_name }));
              return {
                id: o.id,
                poll_id: o.poll_id,
                place_id: o.place_id,
                label: o.label,
                city: snap.city,
                price_per_person: snap.price_per_person,
                image_url: snap.image_url,
                added_by: o.added_by || 'Marchelino',
                voters,
              };
            }),
          };
        }
      }
    } catch {
      // fallback
    }
  }

  return readJsonSafe<GroupPoll>(POLLS_PATH, DEFAULT_GROUP_POLL);
}

export async function mutateServerGroupPoll(action: {
  type: 'add_option' | 'toggle_vote';
  place?: Place;
  addedBy?: string;
  optionId?: string;
  voterToken?: string;
  voterName?: string;
}): Promise<GroupPoll> {
  const poll = await getServerGroupPoll();
  const supabase = await getSupabaseServerClient();

  if (action.type === 'add_option' && action.place) {
    const exists = poll.options.some(
      (o) =>
        o.place_id === action.place!.id ||
        o.label.toLowerCase() === action.place!.name.toLowerCase()
    );
    if (exists) return poll;

    const newOptId = crypto.randomUUID();
    if (supabase) {
      try {
        await supabase.from('poll_options').insert({
          id: newOptId,
          poll_id: poll.id,
          place_id: action.place.id,
          label: action.place.name,
          place_snapshot: action.place,
          added_by: action.addedBy || 'Marchelino',
        });
        return await getServerGroupPoll();
      } catch {
        // fallback
      }
    }

    const updated: GroupPoll = {
      ...poll,
      options: [
        ...poll.options,
        {
          id: newOptId,
          poll_id: poll.id,
          place_id: action.place.id,
          label: action.place.name,
          city: action.place.city,
          price_per_person: action.place.price_per_person,
          image_url: action.place.image_url,
          added_by: action.addedBy || 'Marchelino',
          voters: [],
        },
      ],
    };
    writeJsonSafe(POLLS_PATH, updated);
    return updated;
  }

  if (action.type === 'toggle_vote' && action.optionId && action.voterToken) {
    const opt = poll.options.find((o) => o.id === action.optionId);
    if (!opt) return poll;
    const hasVoted = opt.voters.some((v) => v.voter_token === action.voterToken);

    if (supabase) {
      try {
        if (hasVoted) {
          await supabase
            .from('poll_votes')
            .delete()
            .eq('poll_id', poll.id)
            .eq('option_id', action.optionId)
            .eq('voter_token', action.voterToken);
        } else {
          await supabase.from('poll_votes').insert({
            poll_id: poll.id,
            option_id: action.optionId,
            voter_token: action.voterToken,
            voter_name: action.voterName || 'Traveler',
          });
        }
        return await getServerGroupPoll();
      } catch {
        // fallback
      }
    }

    const updated: GroupPoll = {
      ...poll,
      options: poll.options.map((o) =>
        o.id !== action.optionId
          ? o
          : {
              ...o,
              voters: hasVoted
                ? o.voters.filter((v) => v.voter_token !== action.voterToken)
                : [
                    ...o.voters,
                    {
                      voter_token: action.voterToken!,
                      voter_name: action.voterName || 'Traveler',
                    },
                  ],
            }
      ),
    };
    writeJsonSafe(POLLS_PATH, updated);
    return updated;
  }

  return poll;
}

export async function getOrCreateServerTrip(
  inviteCodeRaw: string,
  createInput?: {
    title?: string;
    destination_city?: string;
    start_date?: string;
    end_date?: string;
    nickname?: string;
    guest_token?: string;
  }
): Promise<TripWorkspaceData> {
  const code = (inviteCodeRaw || 'JOGJA26').toUpperCase();
  const trips = readJsonSafe<Record<string, TripWorkspaceData>>(TRIPS_PATH, {
    JOGJA26: DEFAULT_TRIP_WORKSPACE,
  });

  if (trips[code]) return trips[code];

  const tripId = `trip-${code.toLowerCase()}`;
  const start = createInput?.start_date || '2026-12-12';
  const end = createInput?.end_date || '2026-12-14';
  const created: TripWorkspaceData =
    code === 'JOGJA26'
      ? DEFAULT_TRIP_WORKSPACE
      : {
          id: tripId,
          invite_code: code,
          title: createInput?.title || `Trip ${createInput?.destination_city || 'Indonesia'}`,
          destination_city: createInput?.destination_city || 'Yogyakarta',
          start_date: start,
          end_date: end,
          members: [
            {
              id: crypto.randomUUID(),
              trip_id: tripId,
              guest_token: createInput?.guest_token || 'guest-marchelino',
              nickname: createInput?.nickname || 'Marchelino',
              avatar_color: '#4F46E5',
              role: 'owner',
              joined_at: new Date().toISOString(),
            },
          ],
          days: generateDaysBetween(start, end, tripId),
          items: [],
        };

  trips[code] = created;
  writeJsonSafe(TRIPS_PATH, trips);
  return created;
}

export async function saveServerTrip(trip: TripWorkspaceData): Promise<TripWorkspaceData> {
  const trips = readJsonSafe<Record<string, TripWorkspaceData>>(TRIPS_PATH, {
    JOGJA26: DEFAULT_TRIP_WORKSPACE,
  });
  trips[trip.invite_code.toUpperCase()] = trip;
  writeJsonSafe(TRIPS_PATH, trips);
  return trip;
}

export async function addPlaceToServerTrip(
  inviteCode: string,
  place: Place,
  nickname: string,
  guestToken: string
): Promise<TripWorkspaceData> {
  const trip = await getOrCreateServerTrip(inviteCode);
  const exists = trip.items.some((i) => i.place_id === place.id || i.place_snapshot.id === place.id);
  if (exists) return trip;

  const maxPos = trip.items
    .filter((i) => i.status === 'wishlist')
    .reduce((m, i) => Math.max(m, i.position_index), 0);

  const newItem: ItineraryItem = {
    id: crypto.randomUUID(),
    trip_id: trip.id,
    trip_day_id: null,
    place_id: place.id,
    place_snapshot: place,
    status: 'wishlist',
    position_index: maxPos + 1000,
    time_slot:
      place.category === 'restoran'
        ? '19:00 – 21:00'
        : place.category === 'cafe'
          ? '15:00 – 17:30'
          : '09:00 – 11:30',
    cost_type: 'individual',
    estimated_cost: place.price_per_person,
    notes: place.mood_tags.slice(0, 3).map((t) => `#${t}`).join(' '),
    added_by_nickname: nickname || 'Marchelino',
    ai_mood_score: place.mood_match_percentage || 95,
    votes: [{ voter_token: guestToken || 'guest-marchelino', voter_name: nickname || 'Marchelino' }],
    comments: [],
    created_at: new Date().toISOString(),
  };

  return await saveServerTrip({ ...trip, items: [...trip.items, newItem] });
}
