import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export type EventRow = {
  id: string;
  name: string;
  season: string | null;
  starts_on: string | null;
  created_at: string;
};

export async function listEvents() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as EventRow[];
}

export async function createEvent(input: { name: string; season?: string; starts_on?: string }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("events")
    .insert([
      {
        name: input.name,
        season: input.season ?? null,
        starts_on: input.starts_on ?? null,
      },
    ])
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as EventRow;
}

export async function getActiveEventId() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("active_event")
    .select("event_id")
    .eq("id", 1)
    .single();

  if (error) throw new Error(error.message);
  return (data?.event_id ?? null) as string | null;
}

export async function setActiveEventId(eventId: string | null) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("active_event")
    .upsert(
      { id: 1, event_id: eventId, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );

  if (error) throw new Error(error.message);
  return true;
}

export async function getActiveEvent() {
  const activeId = await getActiveEventId();
  if (!activeId) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("events").select("*").eq("id", activeId).single();
  if (error) throw new Error(error.message);
  return data as EventRow;
}