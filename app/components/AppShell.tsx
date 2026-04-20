"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AppNotificationBell from "@/app/components/AppNotificationBell";
import type { UserRole } from "@/lib/types";

interface AppShellProps {
  children: React.ReactNode;
  userRole: UserRole;
  userEmail: string;
  roasteryId: string;
}

interface NavItem {
  href: string;
  label: string;
  allowedRoles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/roasting",
    label: "Roasting",
    allowedRoles: ["head_roaster", "warehouse_manager", "taster", "admin"],
  },
  {
    href: "/inventory",
    label: "Inventory",
    allowedRoles: [
      "head_roaster",
      "warehouse_manager",
      "sales_person",
      "admin",
    ],
  },
  {
    href: "/cupping",
    label: "Cupping",
    allowedRoles: ["head_roaster", "sales_person", "taster", "admin"],
  },
  {
    href: "/orders",
    label: "Orders",
    allowedRoles: ["warehouse_manager", "sales_person", "admin"],
  },
  {
    href: "/admin/users",
    label: "Users",
    allowedRoles: ["admin"],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  head_roaster: "Head Roaster",
  warehouse_manager: "Warehouse Manager",
  sales_person: "Sales Person",
  taster: "Taster",
  admin: "Admin",
};

const ROLE_BADGE_COLORS: Record<UserRole, string> = {
  head_roaster: "bg-amber-500/15 text-amber-300",
  warehouse_manager: "bg-blue-500/15 text-blue-300",
  sales_person: "bg-violet-500/15 text-violet-300",
  taster: "bg-teal-500/15 text-teal-300",
  admin: "bg-rose-500/15 text-rose-300",
};

export default function AppShell({
  children,
  userRole,
  userEmail,
  roasteryId,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(userRole)
  );

  const initials = (userEmail[0] ?? "?").toUpperCase();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="flex h-screen bg-stone-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-stone-950 flex flex-col">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-stone-800">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="h-8 w-8 rounded-lg bg-amber-500 flex items-center justify-center flex-shrink-0 shadow-sm">
              <svg
                className="h-4.5 w-4.5 text-stone-950"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.047 8.287 8.287 0 009 9.601a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z"
                />
              </svg>
            </div>
            <span className="text-sm font-bold text-stone-100 tracking-tight group-hover:text-white transition-colors">
              Roastery OS
            </span>
          </Link>
        </div>

        {/* Navigation */}
        <nav
          className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto"
          aria-label="Main navigation"
        >
          {visibleNavItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-stone-800 text-amber-300"
                    : "text-stone-400 hover:bg-stone-900 hover:text-stone-200"
                }`}
              >
                <NavIcon href={item.href} />
                {item.label}
                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User info + sign out */}
        <div className="px-3 py-4 border-t border-stone-800 space-y-1">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
            <div className="h-7 w-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-xs font-bold text-amber-300 flex-shrink-0 select-none">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-stone-300 truncate" title={userEmail}>
                {userEmail}
              </p>
              <span
                className={`inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${ROLE_BADGE_COLORS[userRole]}`}
              >
                {ROLE_LABELS[userRole]}
              </span>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-stone-500 hover:text-stone-200 hover:bg-stone-900 transition-colors cursor-pointer"
          >
            <svg
              className="h-4 w-4 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.75}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
              />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header bar */}
        <header className="h-14 flex-shrink-0 bg-white border-b border-stone-200 flex items-center justify-between px-6">
          {/* Page title */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-stone-800">
              {getPageTitle(pathname)}
            </span>
          </div>

          {/* Right: notifications + user */}
          <div className="flex items-center gap-3">
            <AppNotificationBell userRole={userRole} roasteryId={roasteryId} />

            <div className="flex items-center gap-2">
              <div
                className="h-7 w-7 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center text-xs font-bold text-amber-800 select-none flex-shrink-0"
                aria-hidden="true"
              >
                {initials}
              </div>
              <span className="text-sm text-stone-600 hidden lg:block truncate max-w-[180px]" title={userEmail}>
                {userEmail}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-stone-50 px-8 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/roasting")) return "Roasting";
  if (pathname.startsWith("/inventory")) return "Inventory";
  if (pathname.startsWith("/cupping")) return "Cupping";
  if (pathname.startsWith("/orders")) return "Orders";
  if (pathname.startsWith("/admin/users")) return "User Management";
  if (pathname === "/dashboard") return "Dashboard";
  return "";
}

function NavIcon({ href }: { href: string }) {
  if (href === "/roasting") {
    return (
      <svg
        className="h-4 w-4 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.047 8.287 8.287 0 009 9.601a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z"
        />
      </svg>
    );
  }

  if (href === "/inventory") {
    return (
      <svg
        className="h-4 w-4 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
        />
      </svg>
    );
  }

  if (href === "/cupping") {
    return (
      <svg
        className="h-4 w-4 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
        />
      </svg>
    );
  }

  if (href === "/orders") {
    return (
      <svg
        className="h-4 w-4 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
        />
      </svg>
    );
  }

  if (href === "/admin/users") {
    return (
      <svg
        className="h-4 w-4 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
        />
      </svg>
    );
  }

  return null;
}
