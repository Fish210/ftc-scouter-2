// app/api/admin/approve/route.ts
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/app/lib/auth/apiGuard";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

/**
 * Example approve endpoint.
 * Expects JSON: { user_id: string }
 */
export async function POST(req: Request) {
  const blocked = await requireAdminApi(req);
  if (blocked) return blocked;

  const supabase = await createSupabaseServerClient();

  const body = await req.json();
  const user_id = body?.user_id;

  if (!user_id) {
    return NextResponse.json({ error: "user_id required" }, { status: 400 });
  }

  // TODO: Replace this with your real approval logic (DB update)
  // Example placeholder:
  const { error } = await supabase
    .from("memberships")
    .update({ status: "approved" })
    .eq("user_id", user_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}