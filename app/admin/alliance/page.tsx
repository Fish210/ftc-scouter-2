import { allianceRanking } from "@/app/lib/services/analytics";

export default async function AlliancePage() {
  const ranked = await allianceRanking(3470, 0.25);
  const top = ranked.slice(0, 15);

  return (
    <div style={{ maxWidth: 980, margin: "30px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>Alliance Ranking</h1>
      <p style={{ opacity: 0.75 }}>
        If fit_score exists, ranks by fit_score. Otherwise ranks by (mean - 0.25·std).
      </p>

      <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
        {top.map((r, i) => (
          <div key={r.team_number} style={row}>
            <div style={{ fontWeight: 900 }}>
              #{i + 1} · Team {r.team_number} · Score {r.rank_score.toFixed(2)}
            </div>
            <div style={{ opacity: 0.75 }}>
              Mean {r.used_mean.toFixed(2)} · Std {r.used_std.toFixed(2)} · Fit {r.fit_score ?? "—"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const row: React.CSSProperties = { padding: 12, borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)" };