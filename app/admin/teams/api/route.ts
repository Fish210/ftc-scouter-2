import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/auth/requireAdmin";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { supabase } = guard;

  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .order("team_number");

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, data });
}
