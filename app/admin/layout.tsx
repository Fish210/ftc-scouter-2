// app/admin/layout.tsx
import AdminGate from "@/app/components/auth/AdminGate";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminGate>{children}</AdminGate>;
}