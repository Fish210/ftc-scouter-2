// app/layout.tsx
import "./globals.css";
import AppHeader from "@/components/AppHeader";

export const metadata = {
  title: "FTC Scouter",
  description: "Alliance optimization, scouting, analytics — built for FTC competition performance.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppHeader />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}