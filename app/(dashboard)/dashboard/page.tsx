import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isUserRole } from "@/lib/types";
import type { UserRole } from "@/lib/types";

interface ModuleCard {
  href: string;
  name: string;
  description: string;
  allowedRoles: UserRole[];
  iconColor: string;
  iconBg: string;
  icon: "roasting" | "inventory" | "cupping" | "orders" | "users";
}

const MODULE_CARDS: ModuleCard[] = [
  {
    href: "/roasting",
    name: "Roasting",
    description: "Log and track every batch with checkpoint data.",
    allowedRoles: ["head_roaster", "warehouse_manager", "admin"],
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50 border-amber-100",
    icon: "roasting",
  },
  {
    href: "/inventory",
    name: "Inventory",
    description: "Monitor stock levels across all green coffee lots.",
    allowedRoles: [
      "head_roaster",
      "warehouse_manager",
      "sales_person",
      "admin",
    ],
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50 border-blue-100",
    icon: "inventory",
  },
  {
    href: "/cupping",
    name: "Cupping",
    description: "Score and record flavor profiles linked to roasts.",
    allowedRoles: ["head_roaster", "sales_person", "taster", "admin"],
    iconColor: "text-teal-600",
    iconBg: "bg-teal-50 border-teal-100",
    icon: "cupping",
  },
  {
    href: "/orders",
    name: "Orders",
    description: "Manage customer orders from intake to delivery.",
    allowedRoles: ["warehouse_manager", "sales_person", "admin"],
    iconColor: "text-violet-600",
    iconBg: "bg-violet-50 border-violet-100",
    icon: "orders",
  },
  {
    href: "/admin/users",
    name: "Users",
    description: "Invite team members and manage access.",
    allowedRoles: ["admin"],
    iconColor: "text-sky-600",
    iconBg: "bg-sky-50 border-sky-100",
    icon: "users",
  },
];

const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  head_roaster: "Head Roaster",
  warehouse_manager: "Warehouse Manager",
  sales_person: "Sales Person",
  taster: "Taster",
  admin: "Admin",
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  if (!isUserRole(profile.role)) {
    redirect("/login");
  }

  const userRole: UserRole = profile.role;
  const displayName =
    profile.full_name ?? profile.email ?? user.email ?? "there";

  const visibleCards = MODULE_CARDS.filter((card) =>
    card.allowedRoles.includes(userRole)
  );

  return (
    <div className="max-w-5xl">
      {/* Greeting */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-stone-900">
          Good to have you back, {displayName.split("@")[0]} 👋
        </h2>
        <p className="mt-1.5 text-sm text-stone-500">
          {ROLE_DISPLAY_NAMES[userRole]} — pick a module below to continue.
        </p>
      </div>

      {/* Module cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleCards.map((card) => (
          <ModuleCardItem key={card.href} card={card} />
        ))}
      </div>
    </div>
  );
}

function ModuleCardItem({ card }: { card: ModuleCard }) {
  return (
    <Link
      href={card.href}
      className="group bg-white rounded-2xl border border-stone-200 shadow-xs p-6 flex flex-col gap-4 hover:shadow-md hover:border-stone-300 transition-all duration-200 cursor-pointer"
    >
      {/* Icon */}
      <div
        className={`h-11 w-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${card.iconBg} ${card.iconColor}`}
      >
        <ModuleIcon name={card.icon} />
      </div>

      {/* Text */}
      <div className="flex-1">
        <h3 className="text-base font-semibold text-stone-900 group-hover:text-stone-800 mb-1">
          {card.name}
        </h3>
        <p className="text-sm text-stone-500 leading-relaxed">
          {card.description}
        </p>
      </div>

      {/* Arrow hint */}
      <div className="flex items-center gap-1 text-xs font-medium text-stone-400 group-hover:text-stone-600 transition-colors">
        Open {card.name}
        <svg
          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
          />
        </svg>
      </div>
    </Link>
  );
}

function ModuleIcon({ name }: { name: ModuleCard["icon"] }) {
  if (name === "roasting") {
    return (
      <svg
        className="h-5 w-5"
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

  if (name === "inventory") {
    return (
      <svg
        className="h-5 w-5"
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

  if (name === "cupping") {
    return (
      <svg
        className="h-5 w-5"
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

  if (name === "orders") {
    return (
      <svg
        className="h-5 w-5"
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

  if (name === "users") {
    return (
      <svg
        className="h-5 w-5"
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
