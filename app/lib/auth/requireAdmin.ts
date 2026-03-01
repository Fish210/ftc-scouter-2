// app/lib/auth/requireAdmin.ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export type AdminGuardFail = {
  ok: false;
  response: NextResponse;
};

export type AdminGuardOk = {
  ok: true;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  user: { id: string; email?: string | null };
  member: {
    org_id: string;
    role: "admin" | "scout" | "viewer";
    status: string;
  };
};

export type AdminGuard = AdminGuardFail | AdminGuardOk;

function isApproved(status: any) {
  return status === "approved" || status === "active";
}

export async function requireAdmin(): Promise<AdminGuard> {
  const supabase = await createSupabaseServerClient();

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  const user = userData?.user ?? null;

  if (userErr || !user) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 }),
    };
  }

  const { data: member, error: memErr } = await supabase
    .from("org_members")
    .select("org_id, role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (memErr) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: memErr.message }, { status: 500 }),
    };
  }

  if (!member || !isApproved(member.status)) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Not approved" }, { status: 403 }),
    };
  }

  if (member.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    supabase,
    user: { id: user.id, email: user.email },
    member: {
      org_id: member.org_id,
      role: member.role,
      status: member.status,
    },
  };
}
