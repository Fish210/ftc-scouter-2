"use client";

import { useEffect, useMemo, useState } from "react";

type TeamRow = {
  id: string;
  team_number: number;
  name: string | null;
  created_at?: string;
};

export default function TeamsClient({
  isAdmin,
  initialTeams,
  userEmail,
  myTeamNumber,
}: {
  isAdmin: boolean;
  initialTeams: TeamRow[];
  userEmail: string | null;
  myTeamNumber: number | null;
}) {
  const [teams, setTeams] = useState<TeamRow[]>(initialTeams);
  const [teamNumber, setTeamNumber] = useState<string>("");
  const [teamName, setTeamName] = useState<string>("");
  const [msg, setMsg] = useState<string>("");

  const [joinTeamNumber, setJoinTeamNumber] = useState<number>(myTeamNumber ?? 0);
  const [joinMsg, setJoinMsg] = useState<string>("");

  async function reloadTeams() {
    const res = await fetch("/api/admin/teams", { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      // if admin endpoint blocked, fallback to /api/teams (read-only)
      const res2 = await fetch("/api/teams", { cache: "no-store" });
      const json2 = await res2.json().catch(() => ({}));
      if (res2.ok) setTeams(json2.teams ?? []);
      return;
    }
    setTeams(json.teams ?? []);
  }

  const teamOptions = useMemo(() => {
    return [...teams]
      .sort((a, b) => a.team_number - b.team_number)
      .map((t) => ({
        value: t.team_number,
        label: `${t.team_number}${t.name ? ` — ${t.name}` : ""}`,
      }));
  }, [teams]);

  async function addTeam() {
    setMsg("");
    const n = Number(teamNumber);
    if (!Number.isFinite(n) || n <= 0) {
      setMsg("Enter a valid Team # (must be > 0).");
      return;
    }

    const res = await fetch("/api/admin/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ team_number: n, name: teamName }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg(json?.error ?? "Error adding team");
      return;
    }

    setTeamNumber("");
    setTeamName("");
    setMsg(`Added team ${json?.team?.team_number ?? n} ✅`);
    await reloadTeams();
  }

  async function deleteTeam(id: string) {
    setMsg("");
    const res = await fetch(`/api/admin/teams?id=${id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg(json?.error ?? "Error deleting team");
      return;
    }
    setMsg("Deleted ✅");
    await reloadTeams();
  }

  async function joinTeam() {
    setJoinMsg("");
    if (!joinTeamNumber || joinTeamNumber <= 0) {
      setJoinMsg("Pick a team first.");
      return;
    }

    const res = await fetch("/api/profile/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ team_number: joinTeamNumber }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setJoinMsg(json?.error ?? "Could not join team");
      return;
    }

    setJoinMsg(`Joined team ${joinTeamNumber} ✅`);
  }

  useEffect(() => {
    // keep list fresh if admin adds teams elsewhere
    setTeams(initialTeams);
  }, [initialTeams]);

  return (
    <div>
      <h1 className="h1">Teams</h1>
      <div className="small" style={{ color: "var(--muted)", marginTop: 6 }}>
        Browse team info and statistics
      </div>

      {/* Scout join flow */}
      <div className="cardFlat" style={{ padding: 16, marginTop: 14 }}>
        <div style={{ fontWeight: 1000 }}>Scout — Join your team</div>
        <div className="small" style={{ color: "var(--muted)", marginTop: 6 }}>
          {userEmail ? `Signed in as ${userEmail}` : "You must be signed in."}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
          <select
            className="input"
            value={joinTeamNumber}
            onChange={(e) => setJoinTeamNumber(Number(e.target.value))}
            style={{ width: 320 }}
            disabled={!userEmail}
          >
            <option value={0}>Select your team…</option>
            {teamOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <button className="btn btnPrimary" onClick={joinTeam} disabled={!userEmail}>
            Join Team
          </button>
        </div>

        <div className="small" style={{ marginTop: 10 }}>
          Current team:{" "}
          <b>{myTeamNumber ? myTeamNumber : "Not set"}</b>
        </div>

        {joinMsg ? <div className="small" style={{ marginTop: 10 }}>{joinMsg}</div> : null}
      </div>

      {/* Admin panel embedded on /teams */}
      {isAdmin ? (
        <div className="cardFlat" style={{ padding: 16, marginTop: 16 }}>
          <div style={{ fontWeight: 1000 }}>Admin — Manage Teams</div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
            <input
              className="input"
              type="number"
              placeholder="Team #"
              value={teamNumber}
              onChange={(e) => setTeamNumber(e.target.value)}
              min={1}
              style={{ width: 160 }}
            />
            <input
              className="input"
              placeholder="Team Name (optional)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              style={{ width: 260 }}
            />
            <button className="btn btnPrimary" onClick={addTeam}>
              Add Team
            </button>
            <button className="btn" onClick={reloadTeams}>
              Refresh
            </button>
          </div>

          {msg ? <div className="small" style={{ marginTop: 10 }}>{msg}</div> : null}

          <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
            {teams.length === 0 ? (
              <div className="small" style={{ color: "var(--muted)" }}>No teams yet.</div>
            ) : (
              teams.map((t) => (
                <div
                  key={t.id}
                  className="cardFlat"
                  style={{
                    padding: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div>
                    <b>{t.team_number}</b> — {t.name ?? "No name"}
                  </div>
                  <button className="btn" onClick={() => deleteTeam(t.id)}>
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* Non-admin list view */}
      {!isAdmin ? (
        <div className="cardFlat" style={{ padding: 16, marginTop: 16 }}>
          {teams.length === 0 ? (
            <div className="small" style={{ color: "var(--muted)" }}>No teams found</div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {teams.map((t) => (
                <a key={t.id} href={`/teams/${t.team_number}`} className="cardFlat" style={{ padding: 14 }}>
                  <b>{t.team_number}</b> — {t.name ?? "No name"}
                </a>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}