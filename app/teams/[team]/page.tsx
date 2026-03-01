import { listMatches, totalPoints } from "@/app/lib/services/scouting";
import { mean, std } from "@/app/lib/services/analytics";

export default async function TeamPage({ params }: { params: { team: string } }) {
  const team = Number(params.team);
  const matches = await listMatches({ team_number: team });
  const totals = matches.map((m) => totalPoints(m));

  const m = mean(totals);
  const s = std(totals);

  return (
    <div style={{ maxWidth: 900, margin: "30px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>Team {team}</h1>
      <p style={{ opacity: 0.75 }}>
        Matches: {matches.length} · Mean: {m.toFixed(2)} · Std: {s.toFixed(2)}
      </p>

      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        {matches.map((r) => (
          <div key={r.id} style={row}>
            <div style={{ fontWeight: 900 }}>Match {r.match_number}</div>
            <div style={{ opacity: 0.75 }}>
              A {r.auto_points} · T {r.teleop_points} · E {r.endgame_points} · Total {totalPoints(r)}
            </div>
            {r.notes ? <div style={{ opacity: 0.7, fontSize: 13 }}>{r.notes}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

const row: React.CSSProperties = { padding: 12, borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)" };