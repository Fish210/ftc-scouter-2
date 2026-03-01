// app/lib/auth/requireScout.ts
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

function isApproved(status: string | null | undefined) {
  return status === "approved" || status === "active";
}

export async function requireScout() {
  const supabase = await createSupabaseServerClient();

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  const user = userData?.user ?? null;

  if (userErr || !user) redirect("/setup?stay=1");

  const { data: member, error: memberErr } = await supabase
    .from("org_members")
    .select("role,status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberErr || !member || !isApproved(member.status)) redirect("/setup?stay=1");
  if (member.role !== "scout" && member.role !== "admin") redirect("/setup?stay=1");

  return { supabase, user, member };
}
