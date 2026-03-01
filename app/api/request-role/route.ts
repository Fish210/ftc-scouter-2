import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabase/admin";

export async function POST(req: Request) {
  try {
    const { role } = await req.json();

    if (role !== "scout" && role !== "viewer") {
      return NextResponse.json({ ok: false, error: "Invalid role" }, { status: 400 });
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    const { data: userData, error: userErr } = await (supabaseAdmin() as any).auth.getUser(token);
    if (userErr || !userData?.user) {
      return NextResponse.json({ ok: false, error: "Invalid token" }, { status: 401 });
    }

    const user_id = userData.user.id;

    // User must already have joined an org
    const { data: mem, error: memErr } = await (supabaseAdmin() as any)
      .from("org_members")
      .select("org_id,user_id")
      .eq("user_id", user_id)
      .maybeSingle();

    if (memErr || !mem) {
      return NextResponse.json({ ok: false, error: "Join a team first" }, { status: 400 });
    }

    const { error: updErr } = await (supabaseAdmin() as any)
      .from("org_members")
      .update({ role, status: "pending" })
      .eq("org_id", mem.org_id)
      .eq("user_id", user_id);

    if (updErr) return NextResponse.json({ ok: false, error: updErr.message }, { status: 500 });

    return NextResponse.json({ ok: true, role, status: "pending" });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}
