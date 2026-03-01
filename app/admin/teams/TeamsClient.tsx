"use client";

import { useEffect, useMemo, useState } from "react";

type TeamRow = {
  id: string;
  org_id: string;
  team_number: number;
  name: string | null;
  notes: string | null;
  created_at: string;
};

export default function TeamsClient() {
  const [rows, setRows] = useState<TeamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string>("");

  // create form
  const [teamNumber, setTeamNumber] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamNotes, setTeamNotes] = useState("");

  // search
  const [q, setQ] = useState("");

  async function load() {
    setMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/teams", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? `Failed (${res.status})`);
      setRows(json.data ?? []);
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Failed to load teams"}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => {
      const hay = `${r.team_number} ${r.name ?? ""} ${r.notes ?? ""}`.toLowerCase();
      return hay.includes(s);
    });
  }, [rows, q]);

  async function createTeam() {
    setMsg("");
    const n = Number(teamNumber);
    if (!Number.isFinite(n) || n <= 0) return setMsg("❌ Team number must be a positive number.");

    try {
      const res = await fetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team_number: n, name: teamName, notes: teamNotes }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? `Create failed (${res.status})`);

      setTeamNumber("");
      setTeamName("");
      setTeamNotes("");
      setMsg("✅ Team added.");
      await load();
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Create failed"}`);
    }
  }

  async function saveRow(id: string, patch: Partial<Pick<TeamRow, "team_number" | "name" | "notes">>) {
    setMsg("");
    try {
      const res = await fetch("/api/admin/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? `Update failed (${res.status})`);
      setRows((prev) => prev.map((r) => (r.id === id ? json.data : r)));
      setMsg("✅ Saved.");
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Save failed"}`);
    }
  }

  async function deleteRow(id: string) {
    setMsg("");
    try {
      const res = await fetch("/api/admin/teams", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? `Delete failed (${res.status})`);
      setRows((prev) => prev.filter((r) => r.id !== id));
      setMsg("✅ Deleted.");
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Delete failed"}`);
    }
  }

  return (
    <main className="min-h-screen bg-[#07111f] text-white">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">Admin — Team Library</h1>
            <p className="mt-2 text-white/70">
              Manage teams for your org. This feeds scouting dropdowns + analytics.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => history.back()}
              className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
            >
              Back
            </button>
            <button
              onClick={load}
              className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
            >
              Refresh
            </button>
          </div>
        </div>

        {msg && (
          <div className="mt-6 rounded-2xl bg-black/30 p-4 ring-1 ring-white/10">
            <div className="text-white/90">{msg}</div>
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Create */}
          <section className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <h2 className="text-lg font-semibold">Add Team</h2>
            <p className="mt-1 text-sm text-white/70">Create a team entry (unique per org).</p>

            <div className="mt-5 space-y-3">
              <label className="block">
                <span className="text-sm text-white/70">Team number</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                  value={teamNumber}
                  onChange={(e) => setTeamNumber(e.target.value)}
                  placeholder="3470"
                />
              </label>

              <label className="block">
                <span className="text-sm text-white/70">Name (optional)</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Patriots"
                />
              </label>

              <label className="block">
                <span className="text-sm text-white/70">Notes (optional)</span>
                <textarea
                  className="mt-1 w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                  value={teamNotes}
                  onChange={(e) => setTeamNotes(e.target.value)}
                  placeholder="Drive style, auto strength, endgame, etc."
                  rows={4}
                />
              </label>

              <button
                onClick={createTeam}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500"
              >
                Add team
              </button>
            </div>
          </section>

          {/* List */}
          <section className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">All Teams</h2>
                <p className="mt-1 text-sm text-white/70">
                  {loading ? "Loading..." : `${filtered.length} teams`}
                </p>
              </div>

              <input
                className="w-[260px] rounded-xl bg-white/5 px-4 py-2 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                placeholder="Search (3470, name, notes...)"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <div className="mt-5 max-h-[560px] space-y-3 overflow-auto pr-1">
              {!loading && filtered.length === 0 && (
                <div className="rounded-xl bg-black/20 p-4 text-white/70 ring-1 ring-white/10">
                  No teams yet. Add one on the left.
                </div>
              )}

              {filtered.map((r) => (
                <TeamCard
                  key={r.id}
                  row={r}
                  onSave={(patch) => saveRow(r.id, patch)}
                  onDelete={() => deleteRow(r.id)}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function TeamCard({
  row,
  onSave,
  onDelete,
}: {
  row: TeamRow;
  onSave: (patch: Partial<Pick<TeamRow, "team_number" | "name" | "notes">>) => void;
  onDelete: () => void;
}) {
  const [team_number, setTeamNumber] = useState(String(row.team_number ?? ""));
  const [name, setName] = useState(row.name ?? "");
  const [notes, setNotes] = useState(row.notes ?? "");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setTeamNumber(String(row.team_number ?? ""));
    setName(row.name ?? "");
    setNotes(row.notes ?? "");
    setDirty(false);
  }, [row.id, row.team_number, row.name, row.notes]);

  function markDirty() {
    if (!dirty) setDirty(true);
  }

  function save() {
    const n = Number(team_number);
    if (!Number.isFinite(n) || n <= 0) return;
    onSave({ team_number: n, name, notes });
    setDirty(false);
  }

  return (
    <div className="rounded-2xl bg-black/25 p-4 ring-1 ring-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/10 px-3 py-1 font-semibold">
            {row.team_number}
          </div>
          <div className="text-white/80">
            <div className="font-semibold">{row.name ?? "—"}</div>
            <div className="text-xs text-white/50">id: {row.id.slice(0, 8)}…</div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={save}
            disabled={!dirty}
            className={[
              "rounded-xl px-4 py-2 font-semibold ring-1",
              dirty
                ? "bg-blue-600/80 ring-blue-400/40 hover:bg-blue-600"
                : "bg-white/5 text-white/40 ring-white/10 cursor-not-allowed",
            ].join(" ")}
          >
            Save
          </button>
          <button
            onClick={onDelete}
            className="rounded-xl bg-red-500/15 px-4 py-2 font-semibold text-red-200 ring-1 ring-red-400/30 hover:bg-red-500/20"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <label className="block">
          <span className="text-xs text-white/60">Team #</span>
          <input
            className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
            value={team_number}
            onChange={(e) => {
              setTeamNumber(e.target.value);
              markDirty();
            }}
          />
        </label>

        <label className="block md:col-span-2">
          <span className="text-xs text-white/60">Name</span>
          <input
            className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              markDirty();
            }}
          />
        </label>

        <label className="block md:col-span-3">
          <span className="text-xs text-white/60">Notes</span>
          <textarea
            className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              markDirty();
            }}
            rows={3}
          />
        </label>
      </div>
    </div>
  );
}
