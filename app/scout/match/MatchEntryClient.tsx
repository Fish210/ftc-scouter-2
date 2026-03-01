"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabaseBrowser } from "@/app/lib/supabase/client";

type TunnelPress = { t_ms: number; kind: "open" };

function Counter({
  label,
  value,
  setValue,
}: {
  label: string;
  value: number;
  setValue: (v: number) => void;
}) {
  return (
    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className="text-sm text-white/70">{label}</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <button
          onClick={() => setValue(Math.max(0, value - 1))}
          className="rounded-xl bg-white/10 px-4 py-2 font-bold hover:bg-white/15"
        >
          −
        </button>
        <div className="text-3xl font-semibold tabular-nums">{value}</div>
        <button
          onClick={() => setValue(value + 1)}
          className="rounded-xl bg-blue-600 px-4 py-2 font-bold hover:bg-blue-500"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function MatchEntryClient() {
  const [orgName, setOrgName] = useState<string>("");

  // header
  const [eventName, setEventName] = useState<string>("(loading event...)");

  // match & team
  const [matchNo, setMatchNo] = useState<number>(1);
  const [matchType, setMatchType] = useState<"qual" | "playoff">("qual");
  const [teamNumber, setTeamNumber] = useState<number>(3470);
  const [teamName, setTeamName] = useState<string>("");

  // counters (decode)
  const [autoLeave, setAutoLeave] = useState<boolean>(false);
  const [aCL, setACL] = useState<number>(0);
  const [aOV, setAOV] = useState<number>(0);
  const [aMotif, setAMotif] = useState<number>(0);
  const [tCL, setTCL] = useState<number>(0);
  const [tOV, setTOV] = useState<number>(0);
  const [tMotif, setTMotif] = useState<number>(0);
  const [tDepot, setTDepot] = useState<number>(0);

  const [notes, setNotes] = useState<string>("");

  // secret tunnel timer
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [tunnel, setTunnel] = useState<TunnelPress[]>([]);
  const startAtRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);

  const [msg, setMsg] = useState<string>("");

  const totalPoints = useMemo(() => {
    const auto =
  3 * (autoLeave ? 1 : 0) + 3 * aCL + 1 * aOV + 2 * aMotif;
    const tele =
      3 * tCL + 1 * tOV + 2 * tMotif + 1 * tDepot;
    return { auto, tele, total: auto + tele };
  }, [autoLeave, aCL, aOV, aMotif, tCL, tOV, tMotif, tDepot]);

  async function getToken() {
    const { data } = await supabaseBrowser.auth.getSession();
    return data.session?.access_token ?? null;
  }

  async function loadActiveEvent() {
    const token = await getToken();
    if (!token) {
      setEventName("(not signed in)");
      return;
    }
    const res = await fetch("/api/scout/active-event", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!json?.ok) {
      setEventName("(no active event)");
      return;
    }
    setEventName(json.event?.name ?? "(no active event)");
  }

  useEffect(() => {
    loadActiveEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // timer tick
  useEffect(() => {
    if (!running) {
      if (tickRef.current) window.clearInterval(tickRef.current);
      tickRef.current = null;
      return;
    }
    tickRef.current = window.setInterval(() => {
      if (startAtRef.current == null) return;
      setElapsedMs(Date.now() - startAtRef.current);
    }, 100);

    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
      tickRef.current = null;
    };
  }, [running]);

  function startTimer() {
    if (running) return;
    startAtRef.current = Date.now() - elapsedMs;
    setRunning(true);
  }
  function stopTimer() {
    setRunning(false);
  }
  function resetTimer() {
    setRunning(false);
    startAtRef.current = null;
    setElapsedMs(0);
    setTunnel([]);
  }
  function pressOpenGate() {
    if (!running || startAtRef.current == null) return;
    const t_ms = Date.now() - startAtRef.current;
    setTunnel((prev) => [...prev, { t_ms, kind: "open" }]);
  }

  async function submit() {
    setMsg("");
    const token = await getToken();
    if (!token) return setMsg("❌ Not signed in.");

    const payload = {
      match_no: matchNo,
      match_type: matchType,
      team_number: teamNumber,
      team_name: teamName || null,
      inputs: {
        auto_leave: autoLeave ? 1 : 0,
        auto_artifact_cl_count: aCL,
        auto_artifact_overflow_count: aOV,
        auto_motif_match_count: aMotif,
        tele_artifact_cl_count: tCL,
        tele_artifact_overflow_count: tOV,
        tele_motif_match_count: tMotif,
        tele_depot_count: tDepot,
      },
      notes,
      tunnel,
    };

    const res = await fetch("/api/scout/submit-entry", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) return setMsg(`❌ ${json?.error ?? "Submit failed"}`);

    setMsg(`✅ Saved entry: ${json.entry_id}`);

    // convenience: bump match #
    setMatchNo((m) => m + 1);

    // reset match inputs (keep team)
    setAutoLeave(false); setACL(0); setAOV(0); setAMotif(0);
    setTCL(0); setTOV(0); setTMotif(0); setTDepot(0);
    setNotes("");
    resetTimer();
  }

  return (
    <main className="min-h-screen bg-[#07111f] text-white">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-semibold">Scout Match Entry</h1>
            <p className="mt-2 text-white/70">
              Active event: <span className="font-semibold text-white">{eventName}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <div className="text-sm text-white/70">Live score (from inputs)</div>
            <div className="mt-1 flex gap-4 text-lg">
              <span>Auto: <b>{totalPoints.auto}</b></span>
              <span>Tele: <b>{totalPoints.tele}</b></span>
              <span>Total: <b>{totalPoints.total}</b></span>
            </div>
          </div>
        </div>

        {/* match / team */}
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="text-sm text-white/70">Match</div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-white/60">Type</span>
                <select
                  className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10"
                  value={matchType}
                  onChange={(e) => setMatchType(e.target.value as any)}
                >
                  <option value="qual">Qual</option>
                  <option value="playoff">Playoff</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-white/60">Match #</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10"
                  type="number"
                  value={matchNo}
                  onChange={(e) => setMatchNo(Number(e.target.value))}
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="text-sm text-white/70">Team</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-white/60">Team #</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10"
                  type="number"
                  value={teamNumber}
                  onChange={(e) => setTeamNumber(Number(e.target.value))}
                />
              </label>

              <label className="block">
                <span className="text-xs text-white/60">Name (optional)</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Team name"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="text-sm text-white/70">Submit</div>
            <button
              onClick={submit}
              className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500"
            >
              Save Match Entry
            </button>
            {msg && <p className="mt-3 text-sm text-white/80">{msg}</p>}
          </div>
        </div>

        {/* counters */}
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
  <div className="text-sm text-white/70">Auto: Leave</div>
  <label className="mt-3 flex items-center gap-3 text-lg font-semibold">
    <input
      type="checkbox"
      className="h-5 w-5 accent-blue-500"
      checked={autoLeave}
      onChange={(e) => setAutoLeave(e.target.checked)}
    />
    Leave ✅
  </label>
</div>
          <Counter label="Auto: Artifact CL" value={aCL} setValue={setACL} />
          <Counter label="Auto: Overflow" value={aOV} setValue={setAOV} />
          <Counter label="Auto: Motif" value={aMotif} setValue={setAMotif} />

          <Counter label="Tele: Artifact CL" value={tCL} setValue={setTCL} />
          <Counter label="Tele: Overflow" value={tOV} setValue={setTOV} />
          <Counter label="Tele: Motif" value={tMotif} setValue={setTMotif} />
          <Counter label="Tele: Depot" value={tDepot} setValue={setTDepot} />
        </div>

        {/* secret tunnel */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <h2 className="text-xl font-semibold">Secret Tunnel Timer</h2>
            <p className="mt-1 text-sm text-white/70">
              Start/Stop/Reset. Tap <b>Open Gate</b> to record timestamps (does not affect scoring).
            </p>

            <div className="mt-4 flex items-center gap-3">
              <div className="rounded-2xl bg-black/30 px-4 py-3 text-2xl font-semibold tabular-nums ring-1 ring-white/10">
                {(elapsedMs / 1000).toFixed(1)}s
              </div>

              <button
                onClick={startTimer}
                className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
              >
                Start
              </button>
              <button
                onClick={stopTimer}
                className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
              >
                Stop
              </button>
              <button
                onClick={resetTimer}
                className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
              >
                Reset
              </button>
            </div>

            <button
              onClick={pressOpenGate}
              disabled={!running}
              className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500 disabled:opacity-40"
            >
              Open Gate (record time)
            </button>
          </div>

          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <h2 className="text-xl font-semibold">Recorded Times</h2>
            <p className="mt-1 text-sm text-white/70">
              If no entries: that means <b>no open gate</b> happened.
            </p>

            <div className="mt-4 max-h-[280px] overflow-auto rounded-xl bg-black/30 p-4 ring-1 ring-white/10">
              {tunnel.length === 0 ? (
                <div className="text-white/60">No presses yet.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-white/70">
                    <tr>
                      <th className="text-left py-1">#</th>
                      <th className="text-left py-1">Time (s)</th>
                      <th className="text-left py-1">Kind</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tunnel.map((p, i) => (
                      <tr key={i} className="border-t border-white/10">
                        <td className="py-1">{i + 1}</td>
                        <td className="py-1 tabular-nums">{(p.t_ms / 1000).toFixed(2)}</td>
                        <td className="py-1">{p.kind}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* notes */}
        <div className="mt-10 rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
          <h2 className="text-xl font-semibold">Notes</h2>
          <textarea
            className="mt-3 w-full min-h-[120px] rounded-xl bg-white/5 p-4 ring-1 ring-white/10 outline-none focus:ring-2 focus:ring-blue-500"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Defense, driver mistakes, cycle speed, weird failures, etc..."
          />
        </div>
      </div>
    </main>
  );
}
