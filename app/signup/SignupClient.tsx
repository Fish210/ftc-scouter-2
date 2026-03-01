"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/app/lib/supabase/browser";

export default function SignupClient() {
  const supabase = createSupabaseBrowserClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function signUp() {
    setLoading(true);
    setMsg("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      setMsg(error.message);
      setLoading(false);
      return;
    }

    setMsg("Account created. Check your email for confirmation.");
    setLoading(false);
  }

  return (
    <div className="card" style={{ maxWidth: 420, margin: "40px auto", padding: 24 }}>
      <h2 style={{ marginBottom: 16 }}>Create Account</h2>

      <input
        className="input"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ marginBottom: 10 }}
      />

      <input
        className="input"
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      <button
        className="btn btnPrimary"
        style={{ width: "100%" }}
        onClick={signUp}
        disabled={loading}
      >
        {loading ? "Creating..." : "Sign Up"}
      </button>

      {msg && (
        <div style={{ marginTop: 12, fontSize: 14 }}>
          {msg}
        </div>
      )}

      <div style={{ marginTop: 16, fontSize: 14 }}>
        Already have an account?{" "}
        <a href="/login" style={{ color: "var(--accent2)" }}>
          Log in
        </a>
      </div>
    </div>
  );
}