// app/lib/auth/requireRole.ts
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export type Role = "admin" | "scout" | "viewer";

function isApproved(status: any) {
  return status === "approved" || status === "active";
}

export async function requireRole(required: Role) {
  const supabase = await createSupabaseServerClient();

  // 1) Must be signed in
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  const user = userData?.user ?? null;

  if (userErr || !user) {
    redirect("/setup?stay=1");
  }

  // 2) Must have membership
  const { data: member, error: memberErr } = await supabase
    .from("org_members")
    .select("org_id, role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberErr || !member) {
    redirect("/setup?stay=1");
  }

  // 3) Must be approved/active
  if (!isApproved(member.status)) {
    redirect("/setup?stay=1");
  }

  // 4) Must match role (admin is allowed to access everything)
  const role = member.role as Role;

  const ok =
    role === "admin" ||
    role === required;

  if (!ok) {
    // if scout/viewer tries admin page etc
    redirect("/setup?stay=1");
  }

  return { supabase, user, member };
}
