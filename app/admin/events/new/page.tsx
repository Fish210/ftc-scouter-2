"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewEventPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [season, setSeason] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setErr(null);
    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, season: season || null, starts_on: startsOn || null }),
    });

    const json = await res.json();
    if (!res.ok) {
      setErr(json.error ?? "Failed");
      return;
    }

    router.push("/admin/events");
  }

  return (
    <div style={{ maxWidth: 520, margin: "30px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>New Event</h1>

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        <input style={inp} placeholder="Event name" value={name} onChange={(e) => setName(e.target.value)} />
        <input style={inp} placeholder="Season (ex: 2025-2026)" value={season} onChange={(e) => setSeason(e.target.value)} />
        <input style={inp} placeholder="Start date (YYYY-MM-DD)" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        {err ? <div style={{ color: "#ff8080", fontWeight: 800 }}>{err}</div> : null}
        <button onClick={submit} style={btn} disabled={!name.trim()}>
          Create
        </button>
      </div>
    </div>
  );
}

const inp: React.CSSProperties = { padding: 10, borderRadius: 12, border: "1px solid rgba(255,255,255,0.18)" };
const btn: React.CSSProperties = { padding: 12, borderRadius: 12, fontWeight: 900, cursor: "pointer" };