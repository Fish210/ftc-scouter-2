// app/teams/page.tsx
import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import TeamsClient from "@/app/teams/TeamsClient";

export default async function TeamsPage() {
  const supabase = await createSupabaseServerClient();

  // user
  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user ?? null;

  // teams list (global)
  const { data: teamsRaw } = await supabase
    .from("teams")
    .select("id, team_number, name, created_at")
    .order("team_number", { ascending: true });

  const teams = teamsRaw ?? [];

  // role (use your existing memberships table IF it exists; otherwise treat as scout)
  // If you don't have memberships, set isAdmin = false unless you hardcode your email.
  let isAdmin = false;

  if (user?.id) {
    // try memberships lookup, but don't crash if table doesn't exist
    const { data: member, error } = await supabase
      .from("memberships")
      .select("role, status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!error && member?.role === "admin" && member?.status === "approved") {
      isAdmin = true;
    }

    // fallback: allow your account as admin (optional)
    if (user.email === "johnmyron.uy@gmail.com") isAdmin = true;
  }

  // current user's team (profile)
  let myTeamNumber: number | null = null;
  if (user?.id) {
    const { data: profile, error: pErr } = await supabase
      .from("profiles")
      .select("team_number")
      .eq("id", user.id)
      .maybeSingle();

    if (!pErr && typeof profile?.team_number === "number") {
      myTeamNumber = profile.team_number;
    }
  }

  return (
    <TeamsClient
      isAdmin={isAdmin}
      initialTeams={teams}
      userEmail={user?.email ?? null}
      myTeamNumber={myTeamNumber}
    />
  );
}