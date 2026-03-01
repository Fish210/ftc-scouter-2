// components/AppHeader.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Me = {
  ok: boolean;
  user?: { email?: string };
  membership?: { role?: string; status?: string };
  org?: { name?: string; team_code?: string };
};

export default function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();

  const [me, setMe] = useState<Me | null>(null);
  const [open, setOpen] = useState(false);

  const email = me?.user?.email ?? "";
  const initials = useMemo(() => {
    const e = (email || "").trim();
    if (!e) return "👤";
    const name = e.split("@")[0];
    const parts = name.split(/[._-]/g).filter(Boolean);
    const a = parts[0]?.[0] ?? name[0] ?? "U";
    const b = parts[1]?.[0] ?? name[1] ?? "";
    return (a + b).toUpperCase();
  }, [email]);

  async function refreshMe() {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) { setMe(null); return; }
      const json = await res.json();
      setMe(json);
    } catch {
      setMe(null);
    }
  }

  useEffect(() => { refreshMe(); }, [pathname]);

  async function signOut() {
    await fetch("/auth/signout", { method: "POST" });
    setOpen(false);
    setMe(null);
    router.push("/");
    router.refresh();
  }

  const signedIn = !!me?.ok;

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        backdropFilter: "blur(10px)",
        background: "rgba(7,10,18,0.65)",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div className="container" style={{ paddingBottom: 14, paddingTop: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                background: "linear-gradient(135deg, rgba(124,58,237,0.9), rgba(34,211,238,0.55))",
                boxShadow: "0 16px 40px rgba(124,58,237,0.22)",
              }}
            />
            <div>
              <div style={{ fontWeight: 1000, letterSpacing: "-0.01em" }}>FTC Scouter</div>
              <div className="small">
                {me?.org?.name ? `${me.org.name} • ${me.org.team_code ?? ""}` : "Alliance + scouting intelligence"}
              </div>
            </div>
          </a>

          <nav style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <a className="btn" href="/scout">Scout</a>
            <a className="btn" href="/teams">Teams</a>
            <a className="btn" href="/analytics/ceiling-risk">Analytics</a>

            <div style={{ position: "relative" }}>
              <button
                className="btn"
                onClick={() => {
                  if (!signedIn) {
                    router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
                    return;
                  }
                  setOpen((v) => !v);
                }}
                aria-label="Account"
                style={{
                  width: 44,
                  height: 44,
                  padding: 0,
                  borderRadius: 14,
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 1000,
                }}
              >
                {signedIn ? initials : "👤"}
              </button>

              {signedIn && open && (
                <div
                  className="cardFlat"
                  style={{
                    position: "absolute",
                    right: 0,
                    marginTop: 8,
                    width: 240,
                    padding: 10,
                  }}
                >
                  <div style={{ padding: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 13 }}>{email}</div>
                    <div className="small" style={{ marginTop: 2 }}>
                      Role: {me?.membership?.role ?? "member"} • {me?.membership?.status ?? "—"}
                    </div>
                  </div>

                  <div style={{ height: 1, background: "rgba(255,255,255,0.08)", margin: "6px 0" }} />

                  <div style={{ display: "grid", gap: 8, padding: 8 }}>
                    <a className="btn" href="/admin" onClick={() => setOpen(false)}>Admin</a>
                    <button className="btn" onClick={signOut}>Sign out</button>
                  </div>
                </div>
              )}
            </div>

            {!signedIn && (
              <a className="btn btnPrimary" href="/login">Log in</a>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}