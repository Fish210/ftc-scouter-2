// app/api/me/route.ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();

    // 1) Auth user (cookie-based session)
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    const user = userData?.user ?? null;

    if (userErr || !user) {
      return NextResponse.json(
        { ok: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    // 2) Membership (DO NOT select our_team_number — it doesn't exist)
    const { data: member, error: memberErr } = await supabase
      .from("org_members")
      .select("org_id, role, status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (memberErr) {
      return NextResponse.json(
        { ok: false, error: memberErr.message },
        { status: 500 }
      );
    }

    // Not in an org yet
    if (!member) {
      return NextResponse.json({
        ok: true,
        user: { id: user.id, email: user.email },
        membership: null,
        org: null,
      });
    }

    // 3) Org info (team code + name)
    const { data: org, error: orgErr } = await supabase
      .from("orgs")
      .select("id, name, team_code")
      .eq("id", member.org_id)
      .maybeSingle();

    if (orgErr) {
      return NextResponse.json(
        { ok: false, error: orgErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email },
      membership: member,
      org: org ?? null,
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}
