// app/lib/auth/admin.ts

// ✅ Put real admin emails here (lowercase recommended)
export const ADMIN_EMAILS = new Set<string>([
  "johnmyron.uy@gmail.com",
]);

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.toLowerCase());
}