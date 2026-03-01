// components/auth/AdminGate.tsx
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/app/lib/supabase/browser";
import { isAdminEmail } from "@/app/lib/auth/admin";

export default function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [ready, setReady] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let alive = true;

    async function run() {
      const supabaseBrowser = createSupabaseBrowserClient();
      const { data, error } = await supabaseBrowser.auth.getUser();

      if (!alive) return;

      // If no session, go login with next=
      if (error || !data.user) {
        router.replace(`/login?next=${encodeURIComponent(pathname || "/admin")}`);
        return;
      }

      // If not admin, show access denied
      const email = data.user.email;
      if (!isAdminEmail(email)) {
        setDenied(true);
        setReady(false);
        return;
      }

      setDenied(false);
      setReady(true);
    }

    run();

    return () => {
      alive = false;
    };
  }, [router, pathname]);

  if (denied) {
    return (
      <div style={{ maxWidth: 520, margin: "40px auto", padding: 16 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Access denied</h1>
        <p style={{ opacity: 0.8, marginBottom: 16 }}>
          You’re signed in, but this account isn’t authorized for the admin panel.
        </p>
        <button
          onClick={async () => {
            const supabaseBrowser = createSupabaseBrowserClient();
            await supabaseBrowser.auth.signOut();
            router.replace("/login");
          }}
          style={{ padding: 12, borderRadius: 10, fontWeight: 700, cursor: "pointer" }}
        >
          Sign out
        </button>
      </div>
    );
  }

  // Prevent flicker while checking session
  if (!ready) return null;

  return <>{children}</>;
}