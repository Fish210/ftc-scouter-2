import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import { getActiveEventId } from "@/app/lib/services/events";

export type MatchRow = {
  id: string;
  event_id: string;
  match_number: number;
  team_number: number;
  auto_points: number;
  teleop_points: number;
  endgame_points: number;
  notes: string | null;
  created_at: string;
};

export function totalPoints(m: Pick<MatchRow, "auto_points" | "teleop_points" | "endgame_points">) {
  return (m.auto_points ?? 0) + (m.teleop_points ?? 0) + (m.endgame_points ?? 0);
}

export async function createMatch(input: {
  event_id?: string;
  match_number: number;
  team_number: number;
  auto_points?: number;
  teleop_points?: number;
  endgame_points?: number;
  notes?: string;
}) {
  const supabase = await createSupabaseServerClient();
  const eventId = input.event_id ?? (await getActiveEventId());
  if (!eventId) throw new Error("No active event set.");

  const { data, error } = await supabase
    .from("matches")
    .insert([
      {
        event_id: eventId,
        match_number: input.match_number,
        team_number: input.team_number,
        auto_points: input.auto_points ?? 0,
        teleop_points: input.teleop_points ?? 0,
        endgame_points: input.endgame_points ?? 0,
        notes: input.notes ?? null,
      },
    ])
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as MatchRow;
}

export async function listMatches(filters?: { event_id?: string; team_number?: number; match_number?: number }) {
  const supabase = await createSupabaseServerClient();
  const eventId = filters?.event_id ?? (await getActiveEventId());
  if (!eventId) throw new Error("No active event set.");

  let q = supabase.from("matches").select("*").eq("event_id", eventId).order("match_number", { ascending: true });

  if (filters?.team_number != null) q = q.eq("team_number", filters.team_number);
  if (filters?.match_number != null) q = q.eq("match_number", filters.match_number);

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as MatchRow[];
}

export async function listTeams(eventId?: string) {
  const supabase = await createSupabaseServerClient();
  const finalEventId = eventId ?? (await getActiveEventId());
  if (!finalEventId) throw new Error("No active event set.");

  // Try team_number first, but don't crash if schema differs
  const { data, error } = await supabase
    .from("matches")
    .select("team_number")
    .eq("event_id", finalEventId);

  if (error) {
    // fallback: try "team" column
    const fallback = await supabase
      .from("matches")
      .select("team")
      .eq("event_id", finalEventId);

    if (fallback.error) throw new Error(fallback.error.message);

    const teams = Array.from(
      new Set((fallback.data ?? []).map((r: any) => Number(r.team)).filter((n) => Number.isFinite(n)))
    ).sort((a, b) => a - b);

    return teams as number[];
  }

  const teams = Array.from(
    new Set((data ?? []).map((r: any) => r.team_number).filter((n: any) => typeof n === "number"))
  ).sort((a, b) => a - b);

  return teams as number[];
}