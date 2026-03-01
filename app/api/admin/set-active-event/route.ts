// app/api/admin/set-active-event/route.ts
import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/auth/requireAdmin";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const event_id = body?.event_id as string | undefined;

    if (!event_id) {
      return NextResponse.json({ ok: false, error: "Missing event_id" }, { status: 400 });
    }

    const guard = await requireAdmin();
    const { supabase, member }: { supabase: any; member: any } = guard as any;
    const org_id = member.org_id;

    // 1) deactivate all
    const { error: offErr }: { error: any } = await supabase
      .from("events")
      .update(({ is_active: false } as any))
      .eq("org_id", org_id);

    if (offErr) return NextResponse.json({ ok: false, error: offErr.message }, { status: 500 });

    // 2) activate chosen
    const { error: onErr }: { error: any } = await supabase
      .from("events")
      .update(({ is_active: true } as any))
      .eq("org_id", org_id)
      .eq("id", event_id);

    if (onErr) return NextResponse.json({ ok: false, error: onErr.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Not authorized" }, { status: 403 });
  }
}
