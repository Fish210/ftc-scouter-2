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

  const activeEventId = (active?.event_id ?? null) as string | null;

  if (!activeEventId) {
    return NextResponse.json({
      ok: true,
      activeEventId: null,
      activeEventName: null,
    });
  }

  // resolve event name
  const { data: ev, error: evErr } = await supabase
    .from("events")
    .select("id,name")
    .eq("id", activeEventId)
    .single();

  if (evErr) {
    return NextResponse.json({
      ok: true,
      activeEventId,
      activeEventName: null,
    });
  }

  return NextResponse.json({
    ok: true,
    activeEventId,
    activeEventName: ev?.name ?? null,
  });
}