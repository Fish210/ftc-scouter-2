"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/app/lib/supabase/client";

export default function AdminClient() {
  const router = useRouter();
  const [msg, setMsg] = useState("");

  async function signOut() {
    setMsg("");
    await supabaseBrowser.auth.signOut();
    router.replace("/setup?stay=1");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#07111f] text-white">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold">Admin</h1>
          <button
            onClick={signOut}
            className="rounded-xl bg-red-600 px-4 py-2 font-semibold hover:bg-red-500"
          >
            Sign out
          </button>
        </div>

        {msg && <p className="mt-4 text-white/80">{msg}</p>}

        <div className="mt-8 rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
          <div className="text-white/70">Admin tools go here (approvals, org settings, etc).</div>
        </div>
      </div>
    </main>
  );
}
