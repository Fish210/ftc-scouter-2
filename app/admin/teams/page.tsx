"use client";

import { useEffect, useState } from "react";

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<any[]>([]);
  const [teamNumber, setTeamNumber] = useState<number>(0);
  const [teamName, setTeamName] = useState<string>("");
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/admin/teams");
    const json = await res.json();
    setTeams(json.teams ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function addTeam() {
    setMsg("");

    const res = await fetch("/api/admin/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        team_number: teamNumber,
        name: teamName,
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      setMsg(json.error ?? "Error");
      return;
    }

    setTeamNumber(0);
    setTeamName("");
    setMsg("Team added ✅");
    load();
  }

  async function deleteTeam(id: string) {
    await fetch(`/api/admin/teams?id=${id}`, {
      method: "DELETE",
    });
    load();
  }

  return (
    <div>
      <h1 className="h1">Admin — Teams</h1>

      <div className="cardFlat" style={{ padding: 16, marginTop: 12 }}>
        <h3>Add Team</h3>

        <input
          className="input"
          type="number"
          placeholder="Team #"
          value={teamNumber}
          onChange={(e) => setTeamNumber(Number(e.target.value))}
          style={{ marginTop: 8 }}
        />

        <input
          className="input"
          placeholder="Team Name (optional)"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          style={{ marginTop: 8 }}
        />

        <button className="btn btnPrimary" onClick={addTeam} style={{ marginTop: 10 }}>
          Add Team
        </button>

        {msg && <div style={{ marginTop: 8 }}>{msg}</div>}
      </div>

      <div className="cardFlat" style={{ padding: 16, marginTop: 16 }}>
        <h3>Teams</h3>

        <div style={{ marginTop: 10 }}>
          {teams.map((t) => (
            <div
              key={t.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: 8,
                borderBottom: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div>
                <b>{t.team_number}</b> — {t.name ?? "No name"}
              </div>
              <button className="btn" onClick={() => deleteTeam(t.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}