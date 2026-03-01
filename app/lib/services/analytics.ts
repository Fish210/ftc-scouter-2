import { listMatches, totalPoints } from "@/app/lib/services/scouting";
import { listPredictions } from "@/app/lib/services/ml";

export function mean(nums: number[]) {
  if (!nums.length) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function std(nums: number[]) {
  if (nums.length < 2) return 0;
  const m = mean(nums);
  const v = mean(nums.map((x) => (x - m) ** 2));
  return Math.sqrt(v);
}

export async function ceilingRiskRows() {
  const matches = await listMatches();
  const byTeam = new Map<number, number[]>();

  for (const m of matches) {
    const t = m.team_number;
    const pts = totalPoints(m);
    if (!byTeam.has(t)) byTeam.set(t, []);
    byTeam.get(t)!.push(pts);
  }

  const preds = await listPredictions();
  const predMap = new Map<number, { mean: number; std: number; fit: number | null }>();
  preds.forEach((p) => predMap.set(p.team_number, { mean: Number(p.predicted_mean), std: Number(p.predicted_std), fit: p.fit_score }));

  const rows = Array.from(byTeam.entries()).map(([team, pts]) => {
    const actualMean = mean(pts);
    const actualStd = std(pts);
    const pred = predMap.get(team);

    return {
      team_number: team,
      actual_mean: actualMean,
      actual_std: actualStd,
      used_mean: pred?.mean ?? actualMean,
      used_std: pred?.std ?? actualStd,
      fit_score: pred?.fit ?? null,
      matches: pts.length,
    };
  });

  rows.sort((a, b) => b.used_mean - a.used_mean);
  return rows;
}

export async function allianceRanking(ourTeam = 3470, riskPenalty = 0.25) {
  // For now: ignore ourTeam unless fit_score exists. If fit_score exists, rank by it.
  const rows = await ceilingRiskRows();

  return rows
    .filter((r) => r.team_number !== ourTeam)
    .map((r) => {
      const score = r.fit_score != null ? r.fit_score : r.used_mean - riskPenalty * r.used_std;
      return { ...r, rank_score: score };
    })
    .sort((a, b) => b.rank_score - a.rank_score);
}