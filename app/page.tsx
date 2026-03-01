"use client";

import { useEffect, useMemo, useState } from "react";

type MeResp = {
  ok: boolean;
  user?: { email?: string };
  membership?: { role?: string; status?: string };
  org?: { id?: string; name?: string; team_code?: string };
};

type ActiveEventResp = {
  ok: boolean;
  activeEventId: string | null;
  activeEventName: string | null;
  error?: string;
};

type ScoutStatsResp = {
  ok: boolean;
  matchCount: number;
  teamCount: number;
  error?: string;
};

export default function HomePage() {
  const [me, setMe] = useState<MeResp | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [activeEventName, setActiveEventName] = useState<string | null>(null);

  const [matchCount, setMatchCount] = useState<number>(0);
  const [teamCount, setTeamCount] = useState<number>(0);

  const signedIn = !!me?.ok;
  const role = me?.membership?.role ?? "member";
  const isAdmin = role === "admin";

  const email = me?.user?.email ?? "";
  const orgLabel = me?.org?.name
    ? `${me.org.name}${me.org.team_code ? ` • ${me.org.team_code}` : ""}`
    : "FTC Scouter";

  const initials = useMemo(() => {
    if (!email) return "U";
    const name = email.split("@")[0];
    const parts = name.split(/[._-]/g).filter(Boolean);
    const a = parts[0]?.[0] ?? name[0] ?? "U";
    const b = parts[1]?.[0] ?? name[1] ?? "";
    return (a + b).toUpperCase();
  }, [email]);

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);

      // 1) who am I?
      const meRes = await fetch("/api/me", { cache: "no-store" });
      if (!alive) return;

      if (!meRes.ok) {
        setMe(null);
        setLoading(false);
        return;
      }

      const meJson = (await meRes.json()) as MeResp;
      setMe(meJson);

      // 2) active event (member endpoint)
      const aeRes = await fetch("/api/active-event", { cache: "no-store" });
      if (!alive) return;

      if (aeRes.ok) {
        const aeJson = (await aeRes.json()) as ActiveEventResp;
        setActiveEventId(aeJson.activeEventId ?? null);
        setActiveEventName(aeJson.activeEventName ?? null);
      } else {
        setActiveEventId(null);
        setActiveEventName(null);
      }

      // 3) scout stats (member endpoint)
      const stRes = await fetch("/api/scout/stats", { cache: "no-store" });
      if (!alive) return;

      if (stRes.ok) {
        const stJson = (await stRes.json()) as ScoutStatsResp;
        setMatchCount(Number(stJson.matchCount ?? 0));
        setTeamCount(Number(stJson.teamCount ?? 0));
      }

      setLoading(false);
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div style={{ paddingTop: 10 }}>
      <div className="pill">⚡ FTC Scouter • Alliance + scouting intelligence</div>

      <section style={{ marginTop: 18 }} className="card">
        <div style={{ padding: 22 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.2fr 0.8fr",
              gap: 16,
              alignItems: "center",
            }}
          >
            <div>
              <h1 className="h1">
                Scout smarter.{" "}
                <span style={{ color: "var(--accent2)" }}>Pick better alliances.</span>{" "}
                Win more matches.
              </h1>

              <p className="h2">
                One dashboard for event control, fast scouting entry, team analytics, and alliance ranking.
              </p>

              <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
                {!signedIn ? (
                  <>
                    <a className="btn btnPrimary" href="/login">Log in →</a>
                    <a className="btn" href="/signup">Create account</a>
                  </>
                ) : (
                  <>
                    <a className="btn btnPrimary" href="/scout">Open Scout Mode →</a>
                    <a className="btn" href="/teams">Teams</a>
                    <a className="btn" href="/analytics/ceiling-risk">Analytics</a>
                    {isAdmin ? <a className="btn" href="/admin">Admin</a> : null}
                  </>
                )}
              </div>

              <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span className="pill">🧠 CatBoost Gradient Boosting</span>
                <span className="pill">📊 Ceiling vs Risk</span>
                <span className="pill">🤝 Alliance ranking</span>
              </div>
            </div>

            <div className="cardFlat" style={{ padding: 16 }}>
              {!signedIn ? (
                <>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 10, color: "var(--muted)" }}>
                    What FTC Scouter does
                  </div>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Feature title="Scout Interface" desc="Fast, match-paced entry with totals and recent logs." />
                    <Feature title="Analytics" desc="Team performance, consistency, and event-wide comparisons." />
                    <Feature title="Alliance Tools" desc="Ranking that balances scoring ceiling and risk." />
                  </div>
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                    <div className="small">Log in to save data and access protected tools.</div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 14,
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 1000,
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      {initials}
                    </div>
                    <div>
                      <div style={{ fontWeight: 1000 }}>{email}</div>
                      <div className="small">{orgLabel}</div>
                      <div className="small">Role: {role}</div>
                    </div>
                  </div>

                  <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
                    <StatRow label="Matches scouted" value={matchCount} />
                    <StatRow label="Teams scouted" value={teamCount} />

                    <div style={{ height: 1, background: "rgba(255,255,255,0.08)", margin: "6px 0" }} />

                    <div style={{ fontWeight: 900, color: "var(--muted)" }}>Event status</div>

                    {activeEventId ? (
                      <div className="cardFlat" style={{ padding: 12 }}>
                        <div style={{ fontWeight: 1000 }}>{activeEventName ?? "Active event set"}</div>
                        <div className="small">Scouting entries attach to this event automatically.</div>
                        <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                          {isAdmin ? <a className="btn" href="/admin/events">Manage events</a> : null}
                          <a className="btn btnPrimary" href="/scout">Start scouting →</a>
                        </div>
                      </div>
                    ) : (
                      <div className="cardFlat" style={{ padding: 12, borderColor: "rgba(245,158,11,0.4)" }}>
                        <div style={{ fontWeight: 1000, color: "rgba(255,220,170,0.95)" }}>
                          No active event set
                        </div>
                        <div className="small">
                          {isAdmin
                            ? "Set one in Admin → Events so scouting attaches to the correct event."
                            : "Ask an admin to set the active event so scouting attaches correctly."}
                        </div>
                        <div style={{ marginTop: 10 }}>
                          {isAdmin ? (
                            <a className="btn btnPrimary" href="/admin/events">Set active event →</a>
                          ) : (
                            <a className="btn" href="/scout">Scout anyway</a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 16 }} className="grid3">
        <InfoCard icon="📌" title="Scout → Strategy" desc="Capture what matters, calculate totals instantly, and turn it into match decisions." />
        <InfoCard icon="📈" title="Ceiling vs Risk" desc="Identify consistent scorers vs high-variance teams — make picks with confidence." />
        <InfoCard icon="🤝" title="Alliance Optimization" desc="Rank partner value using performance and risk, with optional fit scores." />
      </section>

      {loading ? <div style={{ marginTop: 14 }} className="small">Loading your status…</div> : null}
    </div>
  );
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="cardFlat" style={{ padding: 12 }}>
      <div style={{ fontWeight: 900 }}>{title}</div>
      <div className="small" style={{ marginTop: 4 }}>{desc}</div>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="cardFlat" style={{ padding: 12, display: "flex", justifyContent: "space-between", gap: 10 }}>
      <div className="small" style={{ fontWeight: 800 }}>{label}</div>
      <div style={{ fontWeight: 1000 }}>{value}</div>
    </div>
  );
}

function InfoCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="cardFlat" style={{ padding: 16 }}>
      <div style={{ fontSize: 22 }}>{icon}</div>
      <div style={{ fontWeight: 1000, marginTop: 8 }}>{title}</div>
      <div className="small" style={{ marginTop: 6 }}>{desc}</div>
    </div>
  );
}