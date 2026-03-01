import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import { getActiveEventId } from "@/app/lib/services/events";

export type PredictionRow = {
  team_number: number;
  predicted_mean: number;
  predicted_std: number;
  fit_score: number | null;
};

export async function listPredictions(event_id?: string) {
  const supabase = await createSupabaseServerClient();
  const eventId = event_id ?? (await getActiveEventId());
  if (!eventId) return [];

  const { data, error } = await supabase
    .from("team_predictions")
    .select("team_number,predicted_mean,predicted_std,fit_score")
    .eq("event_id", eventId);

  if (error) throw new Error(error.message);
  return (data ?? []) as PredictionRow[];
}