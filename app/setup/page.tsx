"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabaseBrowser } from "@/app/lib/supabase/client";

type Step = "account" | "join" | "role" | "waiting" | "done";

type MeResponse = {
  ok: boolean;
  error?: string;
  user?: { id: string; email?: string };
  membership?: { org_id: string; status: string; role: string };
};

export default function SetupPage() {
  const [step, setStep] = useState<Step>("account");

  // auth inputs
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");

  // join
  const [teamCode, setTeamCode] = useState("");

  // UI state
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [msg, setMsg] = useState<string>("");
  const [meJson, setMeJson] = useState<string>("");

  const pollingRef = useRef<number | null>(null);
  const redirectingRef = useRef(false);

  const stay =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("stay") === "1";

  async function getToken() {
    const { data } = await supabaseBrowser.auth.getSession();
    return data.session?.access_token ?? null;
  }

  async function refreshUser() {
    const { data, error } = await supabaseBrowser.auth.getUser();
    if (error) {
      setUserEmail(null);
      setStep("account");
      return null;
    }
    const e = data.user?.email ?? null;
    setUserEmail(e);

    // If signed in, move forward (but redirect check will decide final)
    if (e && step === "account") setStep("join");

    return data.user ?? null;
  }

  async function fetchMe(): Promise<MeResponse | null> {
    const token = await getToken();
    if (!token) return null;

    const res = await fetch("/api/me", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as MeResponse | null;
    return json;
  }

  function stopPolling() {
    if (pollingRef.current) {
      window.clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }

  function startPolling() {
    if (stay) return;
    if (pollingRef.current) return;

    pollingRef.current = window.setInterval(async () => {
      await checkMeAndMaybeRedirect({ quiet: true });
    }, 2000);
  }

  async function checkMeAndMaybeRedirect(opts?: { quiet?: boolean }) {
    const json = await fetchMe();
    if (!json) {
      if (!opts?.quiet) setMsg("You must sign in first.");
      setStep("account");
      stopPolling();
      return;
    }

    setMeJson(JSON.stringify(json, null, 2));

    if (!json.ok) {
      if (!opts?.quiet) setMsg(`❌ ${json.error ?? "Not authenticated"}`);
      // If auth broke, go back to account
      setStep("account");
      stopPolling();
      return;
    }

    const status = json.membership?.status;
    const role = json.membership?.role;

    if (status === "approved" && role && !stay) {
      // Prevent double redirects
      if (redirectingRef.current) return;
      redirectingRef.current = true;

      const target =
        role === "admin" ? "/admin" : role === "scout" ? "/scout" : "/viewer";

      setMsg(`✅ Approved as ${role.toUpperCase()}. Redirecting now...`);
      setStep("done");
      stopPolling();

      // Give React a tiny moment to paint the message, then hard redirect
      window.setTimeout(() => {
        window.location.assign(target);
      }, 150);

      return;
    }

    // Not approved yet
    if (status) {
      if (!opts?.quiet) setMsg(`ℹ️ Current status: ${status} (role: ${role ?? "none"})`);
      setStep(status === "pending" ? "waiting" : "role");
      startPolling();
    } else {
      if (!opts?.quiet) setMsg("ℹ️ No membership yet. Join a team code first.");
      setStep("join");
      stopPolling();
    }
  }

  // ===== Initial load =====
  useEffect(() => {
    (async () => {
      await refreshUser();
      // If already logged in, immediately check if approved and redirect.
      await checkMeAndMaybeRedirect({ quiet: true });
    })();

    return () => stopPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Auth actions =====
  async function signUp() {
    setMsg("");
    const { error } = await supabaseBrowser.auth.signUp({ email, password: pw });
    if (error) return setMsg(`❌ ${error.message}`);
    setMsg("✅ Signed up. If confirmations are ON, check your email.");
    await refreshUser();
    await checkMeAndMaybeRedirect({ quiet: true });
  }

  async function signIn() {
    setMsg("");
    const { error } = await supabaseBrowser.auth.signInWithPassword({
      email,
      password: pw,
    });
    if (error) return setMsg(`❌ ${error.message}`);

    setMsg("✅ Signed in.");
    await refreshUser();

    // Immediately check + redirect if already approved
    await checkMeAndMaybeRedirect({ quiet: true });

    // If not redirected, continue setup
    setStep("join");
  }

  async function signOut() {
    setMsg("");
    stopPolling();
    redirectingRef.current = false;
    await supabaseBrowser.auth.signOut();
    setUserEmail(null);
    setStep("account");
    setMeJson("");
    setMsg("✅ Signed out.");
  }

  // ===== API actions =====
  async function joinTeam() {
    setMsg("");
    setMeJson("");

    const code = teamCode.trim().toUpperCase();
    if (!code) return setMsg("Enter a team code (ex: FTC3470).");

    const token = await getToken();
    if (!token) {
      setMsg("You must sign in first.");
      setStep("account");
      return;
    }

    const res = await fetch("/api/join", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ team_code: code }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return setMsg(`❌ ${json?.error ?? `Join failed (${res.status})`}`);
    }

    setMsg(`✅ Joined org: ${json.org.name} (${json.org.team_code}). Status: pending`);
    setStep("role");
    startPolling();
  }

  async function requestRole(role: "scout" | "viewer") {
    setMsg("");
    setMeJson("");

    const token = await getToken();
    if (!token) return setMsg("You must sign in first.");

    const res = await fetch("/api/request-role", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ role }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return setMsg(`❌ ${json?.error ?? `Request failed (${res.status})`}`);
    }

    setMsg(`✅ Requested role: ${role.toUpperCase()} (pending admin approval)`);
    setStep("waiting");
    startPolling();
  }

  async function manualCheck() {
    setMsg("");
    await checkMeAndMaybeRedirect({ quiet: false });
  }

  // ===== UI labels =====
  const stepLabel = useMemo(() => {
    switch (step) {
      case "account":
        return "Step 1: Account";
      case "join":
        return "Step 2: Join Team";
      case "role":
        return "Step 3: Request Role";
      case "waiting":
        return "Step 4: Waiting Approval";
      case "done":
        return stay ? "Setup Complete (stay=1 disables redirect)" : "Setup Complete (redirecting)";
      default:
        return "Setup";
    }
  }, [step, stay]);

  return (
    <main className="min-h-screen bg-[#07111f] text-white">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h1 className="text-5xl font-semibold tracking-tight">FTC Scouter — Setup</h1>
            <p className="mt-2 text-white/70">{stepLabel}</p>

            {stay && (
              <p className="mt-2 text-sm text-yellow-300/80">
                Redirect is disabled because you have <code>?stay=1</code> in the URL.
              </p>
            )}
          </div>

          <div className="text-right">
            <div className="text-sm text-white/60">Signed in as</div>
            <div className="font-semibold">{userEmail ?? "Not signed in"}</div>

            {userEmail && (
              <button
                onClick={signOut}
                className="mt-3 rounded-xl bg-red-600 px-5 py-2.5 font-semibold hover:bg-red-500"
              >
                Sign out
              </button>
            )}
          </div>
        </div>

        {/* Progress pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <Pill active={step === "account"}>Account</Pill>
          <Pill active={step === "join"}>Join</Pill>
          <Pill active={step === "role"}>Role</Pill>
          <Pill active={step === "waiting"}>Waiting</Pill>
          <Pill active={step === "done"}>Done</Pill>
        </div>

        {/* Cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <Card
            title="1) Account"
            subtitle="Email + password for dev. (Email confirm might be enabled.)"
            active={step === "account"}
          >
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm text-white/70">Email</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>

              <label className="block">
                <span className="text-sm text-white/70">Password</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  placeholder="••••••••"
                  type="password"
                />
              </label>

              <div className="flex gap-3">
                <button
                  onClick={signIn}
                  className="flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500"
                >
                  Sign in
                </button>
                <button
                  onClick={signUp}
                  className="flex-1 rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
                >
                  Sign up
                </button>
              </div>

              <button
                onClick={async () => {
                  await refreshUser();
                  await checkMeAndMaybeRedirect({ quiet: true });
                }}
                className="w-full rounded-xl bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/10"
              >
                Refresh session
              </button>
            </div>
          </Card>

          <Card
            title="2) Join Team"
            subtitle="Enter your team code to create your org membership."
            active={step === "join"}
          >
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm text-white/70">Team code</span>
                <input
                  className="mt-1 w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-blue-500"
                  value={teamCode}
                  onChange={(e) => setTeamCode(e.target.value)}
                  placeholder="FTC3470"
                />
              </label>

              <button
                onClick={joinTeam}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500"
              >
                Join team
              </button>

              <p className="text-sm text-white/60">
                Calls <code className="text-white/80">POST /api/join</code> to create your{" "}
                <code className="text-white/80">org_members</code> row.
              </p>
            </div>
          </Card>

          <Card
            title="3) Request Role"
            subtitle="Pick your access. Admin approval can be required."
            active={step === "role" || step === "waiting" || step === "done"}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => requestRole("scout")}
                  className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
                >
                  Scout
                </button>
                <button
                  onClick={() => requestRole("viewer")}
                  className="rounded-xl bg-white/10 px-4 py-3 font-semibold hover:bg-white/15"
                >
                  Viewer
                </button>
              </div>

              <button
                onClick={manualCheck}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500"
              >
                Check my status
              </button>

              <p className="text-sm text-white/60">
                Calls <code className="text-white/80">GET /api/me</code> and auto-redirects when approved.
                Add <code className="text-white/80">?stay=1</code> to disable redirect.
              </p>
            </div>
          </Card>
        </div>

        {(msg || meJson) && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-black/30 p-6 ring-1 ring-white/10">
              <h2 className="text-lg font-semibold">Status</h2>
              <p className="mt-3 whitespace-pre-wrap text-white/80">{msg || "—"}</p>
            </div>

            <div className="rounded-2xl bg-black/30 p-6 ring-1 ring-white/10">
              <h2 className="text-lg font-semibold">/api/me response</h2>
              <pre className="mt-3 max-h-[360px] overflow-auto rounded-xl bg-black/40 p-4 text-sm text-white/80 ring-1 ring-white/10">
                {meJson || "—"}
              </pre>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Card({
  title,
  subtitle,
  active,
  children,
}: {
  title: string;
  subtitle: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={[
        "rounded-2xl bg-white/5 p-6 ring-1",
        active ? "ring-blue-500/60" : "ring-white/10",
      ].join(" ")}
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-white/70">{subtitle}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Pill({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span
      className={[
        "rounded-full px-3 py-1 text-sm font-semibold ring-1",
        active
          ? "bg-blue-500/15 text-blue-200 ring-blue-400/40"
          : "bg-white/5 text-white/70 ring-white/10",
      ].join(" ")}
    >
      {children}
    </span>
  );
}
