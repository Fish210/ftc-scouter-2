import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabase/admin";

export async function POST(req: Request) {
  try {
    const { team_code } = await req.json();

    if (!team_code || typeof team_code !== "string") {
      return NextResponse.json({ ok: false, error: "Missing team_code" }, { status: 400 });
    }

    const code = team_code.trim().toUpperCase();

    // Get Bearer token from client
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    // Validate token → get user id
    const { data: userData, error: userErr } = await (supabaseAdmin() as any).auth.getUser(token);
    if (userErr || !userData?.user) {
      return NextResponse.json({ ok: false, error: "Invalid auth token" }, { status: 401 });
    }
    const user_id = userData.user.id;

    // Find org
    const { data: org, error: orgErr } = await (supabaseAdmin() as any)
      .from("orgs")
      .select("id,name,team_code")
      .eq("team_code", code)
      .single();

    if (orgErr || !org) {
      return NextResponse.json({ ok: false, error: "Team code not found" }, { status: 404 });
    }

    // Upsert membership (default viewer + pending)
    const { error: upsertErr } = await (supabaseAdmin() as any)
      .from("org_members")
      .upsert(
        { org_id: org.id, user_id, role: "viewer", status: "pending" },
        { onConflict: "org_id,user_id" }
      );

    if (upsertErr) {
      return NextResponse.json({ ok: false, error: upsertErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, org });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}
