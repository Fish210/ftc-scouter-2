import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();

  // must be signed in
  const { data: auth, error: authErr } = await supabase.auth.getUser();
  if (authErr || !auth.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  // active event id
  const { data: active, error: activeErr } = await supabase
    .from("active_event")
    .select("event_id")
    .eq("id", 1)
    .single();

  if (activeErr) {
    return NextResponse.json({ ok: false, error: activeErr.message }, { status: 500 });
  }

  const eventId = (active?.event_id ?? null) as string | null;

  if (!eventId) {
    return NextResponse.json({ ok: true, matchCount: 0, teamCount: 0 });
  }

  // fetch only team_number to count matches + unique teams
  const { data: rows, error } = await supabase
    .from("matches")
    .select("team_number")
    .eq("event_id", eventId);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const matchCount = rows?.length ?? 0;
  const teams = new Set<number>();

  (rows ?? []).forEach((r: any) => {
    if (typeof r?.team_number === "number") teams.add(r.team_number);
  });

  return NextResponse.json({
    ok: true,
    matchCount,
    teamCount: teams.size,
  });
}