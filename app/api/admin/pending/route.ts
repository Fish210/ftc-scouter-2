import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabase/admin";

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    // Who is calling?
    const { data: userData, error: userErr } = await (supabaseAdmin() as any).auth.getUser(token);
    if (userErr || !userData?.user) {
      return NextResponse.json({ ok: false, error: "Invalid auth token" }, { status: 401 });
    }

    const adminUserId = userData.user.id;

    // Verify caller is an approved admin and get their org_id
    const { data: adminMembership, error: memErr } = await (supabaseAdmin() as any)
      .from("org_members")
      .select("org_id, role, status")
      .eq("user_id", adminUserId)
      .eq("role", "admin")
      .eq("status", "approved")
      .maybeSingle();

    if (memErr || !adminMembership?.org_id) {
      return NextResponse.json({ ok: false, error: "Not authorized (admin only)" }, { status: 403 });
    }

    const org_id = adminMembership.org_id;

    // Get pending members for this org (IMPORTANT: include org_id + user_id)
    const { data, error } = await (supabaseAdmin() as any)
      .from("org_members")
      .select("user_id, org_id, role, status, created_at")
      .eq("org_id", org_id)
      .eq("status", "pending")
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, org_id, pending: data ?? [] });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Server error" }, { status: 500 });
  }
}
