// app/lib/auth/requireAdminApi.ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import { ADMIN_EMAILS } from "@/app/lib/auth/admin";

export async function requireAdminApi(req: Request) {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.getUser();

  // Not signed in
  if (error || !data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Signed in but not admin
  const email = data.user.email?.toLowerCase();
  if (!email || !ADMIN_EMAILS.has(email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Allowed
  return null;
}