"use client";

import { useEffect, useState } from "react";

type EventRow = { id: string; name: string; season: string | null; starts_on: string | null; created_at: string };

export default function EventsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    const [evRes, aeRes] = await Promise.all([
      fetch("/api/admin/events", { cache: "no-store" }),
      fetch("/api/admin/active-event", { cache: "no-store" }),
    ]);

    const evJson = await evRes.json();
    const aeJson = await aeRes.json();

    setEvents(evJson.events ?? []);
    setActiveEventId(aeJson.activeEventId ?? null);
    setLoading(false);
  }

  async function setActive(id: string) {
    await fetch("/api/admin/active-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_id: id }),
    });
    refresh();
  }

  useEffect(() => { refresh(); }, []);

  return (
    <div style={{ maxWidth: 900, margin: "30px auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900 }}>Events</h1>
        <a href="/admin/events/new" style={btn}>+ New Event</a>
      </div>

      {loading ? (
        <p style={{ opacity: 0.7 }}>Loading…</p>
      ) : (
        <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
          {events.map((e) => (
            <div key={e.id} style={row}>
              <div>
                <div style={{ fontWeight: 900 }}>{e.name}</div>
                <div style={{ opacity: 0.75, fontSize: 13 }}>
                  {e.season ?? "—"} · {e.starts_on ?? "—"}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {activeEventId === e.id ? <span style={pill}>ACTIVE</span> : null}
                <button onClick={() => setActive(e.id)} style={btnSmall}>
                  Set Active
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const row: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: 12,
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.12)",
};

const btn: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  fontWeight: 900,
  textDecoration: "none",
  border: "1px solid rgba(255,255,255,0.18)",
};

const btnSmall: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 10,
  fontWeight: 800,
  cursor: "pointer",
};

const pill: React.CSSProperties = {
  padding: "4px 8px",
  borderRadius: 999,
  fontWeight: 900,
  fontSize: 12,
  border: "1px solid rgba(255,255,255,0.18)",
};