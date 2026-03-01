// proxy.ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api") ||
    pathname === "/setup"
  ) {
    return NextResponse.next();
  }

  const res = NextResponse.next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            res.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // 1️⃣ Get user
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  // Not logged in → setup
  if (!user) {
    const url = req.nextUrl.clone();
    url.pathname = "/setup";
    return NextResponse.redirect(url);
  }

  // 2️⃣ Get membership
  const { data: member } = await supabase
    .from("org_members")
    .select("role,status")
    .eq("user_id", user.id)
    .maybeSingle();

  const isApproved = member?.status === "approved" || member?.status === "active";
  const isAdmin = member?.role === "admin";

  // Pending users → scout page
  if (!isApproved && pathname !== "/scout") {
    const url = req.nextUrl.clone();
    url.pathname = "/scout";
    return NextResponse.redirect(url);
  }

  // Non-admins blocked from /admin
  if (pathname.startsWith("/admin") && !isAdmin) {
    const url = req.nextUrl.clone();
    url.pathname = "/scout";
    return NextResponse.redirect(url);
  }

  // Smart homepage redirect
  if (pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = isAdmin ? "/admin" : "/scout";
    return NextResponse.redirect(url);
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
