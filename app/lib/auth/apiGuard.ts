// app/lib/auth/apiGuard.ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

/**
 * Protects admin API routes.
 * Returns a NextResponse (401/403) if blocked, otherwise returns null.
 */
export async function requireAdminApi(req: Request) {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Uses your existing /api/me logic style: check membership role if you store it,
  // otherwise fall back to email allowlist.
  const email = data.user.email?.toLowerCase();

  // ✅ If you want strict email allowlist, edit these:
  const ADMIN_EMAILS = new Set<string>([
    "johnmyron.uy@gmail.com"
  ]);

  if (!email || !ADMIN_EMAILS.has(email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return null;
}