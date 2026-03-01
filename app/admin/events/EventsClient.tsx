"use client";

import { useEffect, useMemo, useState } from "react";

type EventRow = {
  id: string;
  org_id: string;
  name: string;
  location: string | null;
  is_active: boolean;
  created_at: string;
};

export default function EventsClient() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [active, setActive] = useState<EventRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string>("");

  // Create form
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");

  async function loadAll() {
    setMsg("");
    setLoading(true);

    // current active event
    const aRes = await fetch("/api/admin/active-event");
    const aJson = await aRes.json().catch(() => null);
    if (!aRes.ok || !aJson?.ok) {
      setActive(null);
    } else {
      setActive(aJson.data ?? null);
    }

    // list events (you said you already have this working endpoint)
    const eRes = await fetch("/api/admin/events");
    const eJson = await eRes.json().catch(() => null);

    if (!eRes.ok || !eJson?.ok) {
      setMsg(eJson?.error ?? "Failed to load events");
      setEvents([]);
      setLoading(false);
      return;
    }

    setEvents(eJson.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createEvent() {
    setMsg("");

    if (!name.trim()) return setMsg("Event name is required.");

    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), location: location.trim() || null }),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      return setMsg(json?.error ?? `Create failed (${res.status})`);
    }

    setName("");
    setLocation("");
    await loadAll();
  }

  async function setActiveEvent(event_id: string) {
    setMsg("");

    // Optimistic UI
    setEvents((prev) => prev.map((e) => ({ ...e, is_active: e.id === event_id })));
    setActive((prev) => (prev?.id === event_id ? prev : events.find((e) => e.id === event_id) ?? null));

    const res = await fetch("/api/admin/set-active-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_id }),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      // revert by reloading truth
      await loadAll();
      return setMsg(json?.error ?? `Set active failed (${res.status})`);
    }

    await loadAll();
  }

  const activeLabel = useMemo(() => {
    if (!active) return "No active event set";
    return `${active.name}${active.location ? ` • ${active.location}` : ""}`;
  }, [active]);

  return (
    <main className="min-h-screen bg-[#07111f] text-white">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">Admin — Events</h1>
            <p className="mt-2 text-white/70">
              Pick <span className="text-white font-semibold">ONE</span> active event. Scouts + analytics lock to that event automatically.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => history.back()}
              className="rounded-2xl bg-white/10 px-5 py-3 font-semibold hover:bg-white/15"
            >
              Back
            </button>
            <button
              onClick={loadAll}
              className="rounded-2xl bg-white/10 px-5 py-3 font-semibold hover:bg-white/15"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Current active */}
        <section className="mt-8 rounded-3xl bg-black/25 p-6 ring-1 ring-white/10">
          <div className="text-sm text-white/60">Current active event</div>
          <div className="mt-2 text-2xl font-semibold">{activeLabel}</div>
        </section>

        {/* Message */}
        {msg && (
          <div className="mt-6 rounded-2xl bg-black/25 p-5 ring-1 ring-white/10">
            <div className="text-red-300">✖ {msg}</div>
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Create */}
          <section className="rounded-3xl bg-black/25 p-6 ring-1 ring-white/10">
            <h2 className="text-xl font-semibold">Create Event</h2>
            <p className="mt-1 text-white/60">Add a qualifier / league meet / scrimmage.</p>

            <div className="mt-5 space-y-4">
              <label className="block">
                <div className="text-sm text-white/70">Name</div>
                <input
                  className="mt-2 w-full rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10 outline-none focus:ring-2 focus:ring-blue-500"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="NorCal Championship"
                />
              </label>

              <label className="block">
                <div className="text-sm text-white/70">Location (optional)</div>
                <input
                  className="mt-2 w-full rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10 outline-none focus:ring-2 focus:ring-blue-500"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Palo Alto HS"
                />
              </label>

              <button
                onClick={createEvent}
                className="w-full rounded-2xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500"
              >
                Create
              </button>
            </div>
          </section>

          {/* List */}
          <section className="rounded-3xl bg-black/25 p-6 ring-1 ring-white/10">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">All Events</h2>
              <div className="text-sm text-white/60">{events.length} total</div>
            </div>
            <p className="mt-1 text-white/60">Click “Set active” to switch the whole system.</p>

            <div className="mt-5 space-y-3">
              {loading ? (
                <div className="text-white/60">Loading…</div>
              ) : events.length === 0 ? (
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 text-white/70">
                  No events yet. Create one on the left.
                </div>
              ) : (
                events.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10"
                  >
                    <div>
                      <div className="text-lg font-semibold">
                        {e.name}
                        {e.is_active && <span className="ml-2 rounded-full bg-blue-500/20 px-2 py-1 text-xs text-blue-200 ring-1 ring-blue-400/40">ACTIVE</span>}
                      </div>
                      <div className="mt-1 text-sm text-white/60">{e.location ?? "—"}</div>
                    </div>

                    <button
                      disabled={e.is_active}
                      onClick={() => setActiveEvent(e.id)}
                      className={[
                        "rounded-2xl px-4 py-2 font-semibold ring-1",
                        e.is_active
                          ? "cursor-not-allowed bg-white/5 text-white/40 ring-white/10"
                          : "bg-white/10 text-white hover:bg-white/15 ring-white/15",
                      ].join(" ")}
                    >
                      Set active
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
