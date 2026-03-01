// app/scout/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";

type ActiveEventResp = {
  ok: boolean;
  activeEventId: string | null;
  activeEventName: string | null;
  error?: string;
};

type TeamsResp = {
  ok: boolean;
  teams: Array<{ team_number: number; name: string | null }>;
  error?: string;
};

type MatchType = "Qual" | "Semi" | "Final";

export default function ScoutPage() {
  // event
  const [activeEventName, setActiveEventName] = useState<string | null>(null);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);

  // teams dropdown
  const [teamOptions, setTeamOptions] = useState<Array<{ team_number: number; name: string | null }>>([]);

  // match + team
  const [matchType, setMatchType] = useState<MatchType>("Qual");
  const [matchNumber, setMatchNumber] = useState<number>(1);
  const [teamNumber, setTeamNumber] = useState<number>(0);
  const [teamName, setTeamName] = useState<string>("");

  // counters (NO endgame per your request)
  const [autoLeave, setAutoLeave] = useState<number>(0);
  const [autoArtifactCL, setAutoArtifactCL] = useState<number>(0);
  const [autoOverflow, setAutoOverflow] = useState<number>(0);
  const [autoMotif, setAutoMotif] = useState<number>(0);

  const [teleArtifactCL, setTeleArtifactCL] = useState<number>(0);
  const [teleOverflow, setTeleOverflow] = useState<number>(0);
  const [teleMotif, setTeleMotif] = useState<number>(0);
  const [teleDepot, setTeleDepot] = useState<number>(0);

  const [notes, setNotes] = useState<string>("");

  // timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStartMs, setTimerStartMs] = useState<number | null>(null);
  const [timerNowMs, setTimerNowMs] = useState<number>(Date.now());
  const [recordedTimes, setRecordedTimes] = useState<number[]>([]);

  // submit
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string>("");

  // -------------------------
  // SCORING (your real values)
  // motif=1, artifact CL=3, depot=1, leave=3, overflow=1
  // -------------------------
  const autoPoints = useMemo(() => {
    return autoLeave * 3 + autoArtifactCL * 3 + autoOverflow * 1 + autoMotif * 1;
  }, [autoLeave, autoArtifactCL, autoOverflow, autoMotif]);

  const telePoints = useMemo(() => {
    return teleArtifactCL * 3 + teleOverflow * 1 + teleMotif * 1 + teleDepot * 1;
  }, [teleArtifactCL, teleOverflow, teleMotif, teleDepot]);

  const totalPoints = autoPoints + telePoints;

  function formatSec(s: number) {
    return `${s.toFixed(1)}s`;
  }

  const timerDisplay = useMemo(() => {
    if (!timerStartMs) return "0.0s";
    const now = timerRunning ? Date.now() : timerNowMs;
    const sec = Math.max(0, (now - timerStartMs) / 1000);
    return formatSec(sec);
  }, [timerStartMs, timerRunning, timerNowMs]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerNowMs(Date.now()), 50);
    return () => clearInterval(id);
  }, [timerRunning]);

  // load active event
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/active-event", { cache: "no-store" });
        if (!alive) return;
        if (!res.ok) return;
        const json = (await res.json()) as ActiveEventResp;
        setActiveEventId(json.activeEventId ?? null);
        setActiveEventName(json.activeEventName ?? null);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  // load teams list (scouts pick team)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/teams", { cache: "no-store" });
        if (!alive) return;
        if (!res.ok) return;
        const json = (await res.json()) as TeamsResp;
        setTeamOptions(json.teams ?? []);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  function clampNonNeg(n: number) {
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.floor(n));
  }

  function resetEntry() {
    setAutoLeave(0);
    setAutoArtifactCL(0);
    setAutoOverflow(0);
    setAutoMotif(0);

    setTeleArtifactCL(0);
    setTeleOverflow(0);
    setTeleMotif(0);
    setTeleDepot(0);

    setNotes("");
    setRecordedTimes([]);
    setSaveMsg("");
  }

  // Timer controls
  function startTimer() {
    if (timerRunning) return;
    setTimerStartMs(Date.now());
    setTimerNowMs(Date.now());
    setTimerRunning(true);
  }

  function stopTimer() {
    if (!timerRunning) return;
    setTimerRunning(false);
    setTimerNowMs(Date.now());
  }

  function resetTimer() {
    setTimerRunning(false);
    setTimerStartMs(null);
    setTimerNowMs(Date.now());
  }

  function recordGateTime() {
    if (!timerStartMs) return;
    const t = (Date.now() - timerStartMs) / 1000;
    setRecordedTimes((prev) => [...prev, t]);
  }

  async function saveEntry() {
    setSaving(true);
    setSaveMsg("");

    try {
      const payload: any = {
        match_type: matchType,
        match_number: clampNonNeg(matchNumber),
        team_number: clampNonNeg(teamNumber),
        team_name: teamName?.trim() || null,

        auto_leave: clampNonNeg(autoLeave),
        auto_artifact_cl_count: clampNonNeg(autoArtifactCL),
        auto_artifact_overflow_count: clampNonNeg(autoOverflow),
        auto_motif_match_count: clampNonNeg(autoMotif),

        tele_artifact_cl_count: clampNonNeg(teleArtifactCL),
        tele_artifact_overflow_count: clampNonNeg(teleOverflow),
        tele_motif_match_count: clampNonNeg(teleMotif),
        tele_depot_count: clampNonNeg(teleDepot),

        notes: notes?.trim() || null,

        // optional metadata (backend can ignore)
        recorded_times: recordedTimes,
        computed_auto_points: autoPoints,
        computed_tele_points: telePoints,
        computed_total_points: totalPoints,
        active_event_id_hint: activeEventId, // just a hint; server should determine event_id
      };

      if (!payload.team_number || payload.team_number <= 0) {
        setSaveMsg("Pick a team before saving.");
        setSaving(false);
        return;
      }

      const res = await fetch("/api/scout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setSaveMsg(json?.error ? `Error: ${json.error}` : "Error saving match entry.");
        setSaving(false);
        return;
      }

      setSaveMsg("Saved match entry ✅");
      setSaving(false);
      // optional: reset for next match
      // resetEntry();
    } catch (e: any) {
      setSaveMsg(e?.message ? `Error: ${e.message}` : "Error saving match entry.");
      setSaving(false);
    }
  }

  return (
    <div style={{ paddingTop: 10 }}>
      {/* Title row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 1000 }}>Scout Match Entry</div>
          <div className="small" style={{ marginTop: 4 }}>
            Active event:{" "}
            <span style={{ color: "var(--muted)" }}>
              {activeEventName ?? "(no active event)"}
            </span>
          </div>
        </div>

        <div className="pill">
          Live score: <b>Auto: {autoPoints}</b> • <b>Tele: {telePoints}</b> •{" "}
          <b>Total: {totalPoints}</b>
        </div>
      </div>

      {/* Main grid: left content + right submit */}
      <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 320px", gap: 14 }}>
        {/* LEFT */}
        <div style={{ display: "grid", gap: 14 }}>
          {/* Top row: match + team */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="cardFlat" style={{ padding: 14 }}>
              <div className="small" style={{ fontWeight: 900 }}>
                Match
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                <div>
                  <div className="small" style={{ marginBottom: 6 }}>
                    Type
                  </div>
                  <select className="input" value={matchType} onChange={(e) => setMatchType(e.target.value as MatchType)}>
                    <option>Qual</option>
                    <option>Semi</option>
                    <option>Final</option>
                  </select>
                </div>

                <div>
                  <div className="small" style={{ marginBottom: 6 }}>
                    Match #
                  </div>
                  <input className="input" type="number" value={matchNumber} onChange={(e) => setMatchNumber(Number(e.target.value))} min={1} />
                </div>
              </div>
            </div>

            <div className="cardFlat" style={{ padding: 14 }}>
              <div className="small" style={{ fontWeight: 900 }}>
                Team
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                <div>
                  <div className="small" style={{ marginBottom: 6 }}>
                    Pick team
                  </div>

                  <select
                    className="input"
                    value={teamNumber}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      setTeamNumber(n);

                      const found = teamOptions.find((t) => t.team_number === n);
                      setTeamName(found?.name ?? "");
                    }}
                  >
                    <option value={0}>Select a team…</option>
                    {teamOptions.map((t) => (
                      <option key={t.team_number} value={t.team_number}>
                        {t.team_number}
                        {t.name ? ` — ${t.name}` : ""}
                      </option>
                    ))}
                  </select>

                  <div className="small" style={{ marginTop: 6, color: "var(--muted)" }}>
                    Missing team? Ask admin to add it.
                  </div>
                </div>

                <div>
                  <div className="small" style={{ marginBottom: 6 }}>
                    Name (auto/optional)
                  </div>
                  <input className="input" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Team name" />
                </div>
              </div>
            </div>
          </div>

          {/* Counters grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
            <CounterTile label="Auto: Leave" value={autoLeave} setValue={setAutoLeave} />
            <CounterTile label="Auto: Artifact CL" value={autoArtifactCL} setValue={setAutoArtifactCL} />
            <CounterTile label="Auto: Overflow" value={autoOverflow} setValue={setAutoOverflow} />
            <CounterTile label="Auto: Motif" value={autoMotif} setValue={setAutoMotif} />

            <CounterTile label="Tele: Artifact CL" value={teleArtifactCL} setValue={setTeleArtifactCL} />
            <CounterTile label="Tele: Overflow" value={teleOverflow} setValue={setTeleOverflow} />
            <CounterTile label="Tele: Motif" value={teleMotif} setValue={setTeleMotif} />
            <CounterTile label="Tele: Depot" value={teleDepot} setValue={setTeleDepot} />
          </div>

          {/* Timer + Recorded Times */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="cardFlat" style={{ padding: 14 }}>
              <div style={{ fontWeight: 1000 }}>Secret Tunnel Timer</div>
              <div className="small" style={{ marginTop: 6 }}>
                Use Start & Open Gate to record timestamps (does not affect scoring).
              </div>

              <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ fontWeight: 1000, fontSize: 20 }}>{timerDisplay}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" onClick={startTimer} disabled={timerRunning}>
                    Start
                  </button>
                  <button className="btn" onClick={stopTimer} disabled={!timerRunning}>
                    Stop
                  </button>
                  <button className="btn" onClick={resetTimer}>
                    Reset
                  </button>
                </div>
              </div>

              <button className="btn btnPrimary" style={{ width: "100%", marginTop: 10 }} onClick={recordGateTime} disabled={!timerStartMs}>
                Open Gate (record time)
              </button>
            </div>

            <div className="cardFlat" style={{ padding: 14 }}>
              <div style={{ fontWeight: 1000 }}>Recorded Times</div>
              <div className="small" style={{ marginTop: 6 }}>
                If no entries, that means no open gate happened.
              </div>

              <div style={{ marginTop: 12 }}>
                {recordedTimes.length === 0 ? (
                  <div className="small">No presses yet.</div>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {recordedTimes.map((t, i) => (
                      <div key={i} className="cardFlat" style={{ padding: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <div className="small" style={{ fontWeight: 900 }}>
                            Gate #{i + 1}
                          </div>
                          <div style={{ fontWeight: 1000 }}>{formatSec(t)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {recordedTimes.length > 0 ? (
                <button className="btn" style={{ width: "100%", marginTop: 10 }} onClick={() => setRecordedTimes([])}>
                  Clear Times
                </button>
              ) : null}
            </div>
          </div>

          {/* Notes */}
          <div className="cardFlat" style={{ padding: 14 }}>
            <div style={{ fontWeight: 1000 }}>Notes</div>
            <textarea
              className="input"
              style={{ marginTop: 10, minHeight: 110, resize: "vertical" }}
              placeholder="Defense, driver mistakes, cycle speed, weird failures, etc..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* RIGHT: submit panel */}
        <div className="cardFlat" style={{ padding: 14, height: "fit-content", position: "sticky", top: 88 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div style={{ fontWeight: 1000 }}>Submit</div>
            <div className="small" style={{ color: "var(--muted2)" }}>
              {activeEventId ? "Event linked" : "No active event"}
            </div>
          </div>

          <button className="btn btnPrimary" style={{ width: "100%", marginTop: 12 }} onClick={saveEntry} disabled={saving}>
            {saving ? "Saving..." : "Save Match Entry"}
          </button>

          <button className="btn" style={{ width: "100%", marginTop: 10 }} onClick={resetEntry} disabled={saving}>
            Reset Entry
          </button>

          {saveMsg ? (
            <div className="cardFlat" style={{ padding: 10, marginTop: 12 }}>
              <div className="small" style={{ fontWeight: 900 }}>
                {saveMsg}
              </div>
            </div>
          ) : null}

          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
            <div className="small" style={{ fontWeight: 900, marginBottom: 8 }}>
              Quick Summary
            </div>
            <div className="small">
              Auto: <b>{autoPoints}</b>
            </div>
            <div className="small">
              Tele: <b>{telePoints}</b>
            </div>
            <div className="small">
              Total: <b>{totalPoints}</b>
            </div>
          </div>

          <div style={{ marginTop: 12 }} className="small">
            Point values: Motif=1 • Artifact CL=3 • Overflow=1 • Depot=1 • Leave=3
          </div>
        </div>
      </div>

      {/* responsive stacking */}
      <style jsx>{`
        @media (max-width: 980px) {
          div[style*="grid-template-columns: 1fr 320px"] {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 900px) {
          div[style*="repeat(4, 1fr)"] {
            grid-template-columns: 1fr 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

function CounterTile({
  label,
  value,
  setValue,
}: {
  label: string;
  value: number;
  setValue: (n: number) => void;
}) {
  return (
    <div className="cardFlat" style={{ padding: 12 }}>
      <div className="small" style={{ fontWeight: 900 }}>
        {label}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 10 }}>
        <button className="btn" style={{ width: 40, height: 40, padding: 0 }} onClick={() => setValue(Math.max(0, value - 1))}>
          –
        </button>

        <div style={{ fontSize: 20, fontWeight: 1000 }}>{value}</div>

        <button className="btn btnPrimary" style={{ width: 40, height: 40, padding: 0 }} onClick={() => setValue(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}