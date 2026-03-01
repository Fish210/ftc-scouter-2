import { requireScout } from "@/app/lib/auth/requireScout";
import MatchEntryClient from "@/app/scout/match/MatchEntryClient";

export default async function ScoutMatchPage() {
  await requireScout(); // no flicker, server gate
  return <MatchEntryClient />;
}
