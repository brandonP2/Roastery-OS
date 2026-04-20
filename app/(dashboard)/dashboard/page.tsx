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
}

const MODULE_CARDS: ModuleCard[] = [
  {
    href: "/roasting",
    name: "Roasting",
    description: "Log and track every batch with checkpoint data.",
    allowedRoles: ["head_roaster", "warehouse_manager", "admin"],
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
  },
  {
    href: "/cupping",
    name: "Cupping",
    description: "Score and record flavor profiles linked to roasts.",
    allowedRoles: ["head_roaster", "sales_person", "taster", "admin"],
  },
  {
    href: "/orders",
    name: "Orders",
    description: "Manage customer orders from intake to delivery.",
    allowedRoles: ["warehouse_manager", "sales_person", "admin"],
  },
  {
    href: "/admin/users",
    name: "Users",
    description: "Invite team members and manage access.",
    allowedRoles: ["admin"],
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

  const { data: { user } } = await supabase.auth.getUser();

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
      {/* Page heading */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-slate-900">
          Welcome back, {displayName.split("@")[0]}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {ROLE_DISPLAY_NAMES[userRole]} — select a module to get started.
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
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all">
      <div className="mb-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1.5">
          {card.name}
        </h3>
        <p className="text-sm text-slate-500 leading-relaxed">
          {card.description}
        </p>
      </div>
      <Link
        href={card.href}
        className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/30 transition-colors"
      >
        Go to {card.name}
      </Link>
    </div>
  );
}
