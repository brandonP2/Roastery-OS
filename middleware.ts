import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isUserRole, type UserRole } from "@/lib/types";

/** Routes that don't require authentication */
const PUBLIC_ROUTES = ["/login", "/accept-invite"];

/** Default route for each role after login */
const ROLE_HOME: Record<UserRole, string> = {
  head_roaster:      "/roasting",
  warehouse_manager: "/inventory",
  sales_person:      "/orders",
  taster:            "/cupping",
  admin:             "/dashboard",
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Pass through public assets
  if (
    pathname.startsWith("/_next/static") ||
    pathname.startsWith("/_next/image") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Build a response we can mutate (needed for cookie writes)
  let response = NextResponse.next({ request });

  // Create a Supabase client that can read/write cookies on the response
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Write cookies back to both the request and the response
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session — required by @supabase/ssr on every request
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublicRoute = PUBLIC_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + "/")
  );

  // ── Unauthenticated ────────────────────────────────────────────────────────
  if (!user) {
    if (isPublicRoute) {
      return response; // allow /login, /accept-invite
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // ── Authenticated — skip role checks for public routes ────────────────────
  if (isPublicRoute) {
    return response;
  }

  // ── Fetch role + deactivation status from profiles ───────────────────────
  // Note: API routes do not re-check deactivated_at independently. Deactivated
  // users are banned via Supabase Auth (supabase.auth.admin.updateUserById),
  // which invalidates their JWT so all subsequent requests fail auth before
  // reaching business logic.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, deactivated_at")
    .eq("id", user.id)
    .single();

  const role = isUserRole(profile?.role) ? profile.role : undefined;

  // Deactivated users → sign out immediately regardless of token validity
  if (profile?.deactivated_at) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // Profile not found or role unrecognised (e.g. invite still pending) → back to login
  if (!role) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // ── /dashboard → redirect to role-appropriate home (skip if home IS /dashboard) ──
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    const home = ROLE_HOME[role] ?? "/login";
    if (home !== "/dashboard") {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = home;
      return NextResponse.redirect(homeUrl);
    }
  }

  // ── /admin routes → admin only ─────────────────────────────────────────────
  if (pathname.startsWith("/admin") && role !== "admin") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = ROLE_HOME[role];
    return NextResponse.redirect(homeUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static (static files)
     * - _next/image  (image optimisation)
     * - favicon.ico
     */
    "/((?!_next/static|_next/image|favicon\\.ico).*)",
  ],
};
