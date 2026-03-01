import { Suspense } from "react";
import LoginClient from "./LoginClient";

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ maxWidth: 520, margin: "28px auto", padding: 18 }}>Loading...</div>}>
      <LoginClient />
    </Suspense>
  );
}
