import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();

  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user;
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const team_number = Number(body?.team_number);

  if (!Number.isFinite(team_number) || team_number <= 0) {
    return NextResponse.json({ ok: false, error: "team_number must be > 0" }, { status: 400 });
  }

  // ensure team exists
  const { data: team, error: tErr } = await supabase
    .from("teams")
    .select("team_number")
    .eq("team_number", team_number)
    .maybeSingle();

  if (tErr) return NextResponse.json({ ok: false, error: tErr.message }, { status: 500 });
  if (!team) return NextResponse.json({ ok: false, error: "Team not found" }, { status: 404 });

  // upsert profile
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, team_number }, { onConflict: "id" });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, team_number });
}