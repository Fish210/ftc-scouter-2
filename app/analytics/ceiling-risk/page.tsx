import { ceilingRiskRows } from "@/app/lib/services/analytics";

export default async function CeilingRiskPage() {
  const rows = await ceilingRiskRows();

  return (
    <div style={{ maxWidth: 980, margin: "30px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>Ceiling vs Risk</h1>
      <p style={{ opacity: 0.75 }}>
        Using predicted mean/std when available; otherwise computed from scouting totals.
      </p>

      <div style={{ marginTop: 14, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", opacity: 0.8 }}>
              <th style={th}>Team</th>
              <th style={th}>Used Mean</th>
              <th style={th}>Used Std</th>
              <th style={th}>Actual Mean</th>
              <th style={th}>Actual Std</th>
              <th style={th}>Matches</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.team_number} style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}>
                <td style={td}><a href={`/teams/${r.team_number}`} style={{ fontWeight: 900, textDecoration: "none" }}>{r.team_number}</a></td>
                <td style={td}>{r.used_mean.toFixed(2)}</td>
                <td style={td}>{r.used_std.toFixed(2)}</td>
                <td style={td}>{r.actual_mean.toFixed(2)}</td>
                <td style={td}>{r.actual_std.toFixed(2)}</td>
                <td style={td}>{r.matches}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { padding: "10px 8px", fontWeight: 900 };
const td: React.CSSProperties = { padding: "10px 8px" };