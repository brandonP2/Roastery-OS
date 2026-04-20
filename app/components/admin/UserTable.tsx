import type { Profile, UserRole } from "@/lib/types";

interface UserTableProps {
  users: Profile[];
  onDeactivate: (userId: string, email: string) => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  head_roaster: "Head Roaster",
  warehouse_manager: "Warehouse Manager",
  sales_person: "Sales Person",
  taster: "Taster",
  admin: "Admin",
};

const ROLE_BADGE_COLORS: Record<UserRole, string> = {
  head_roaster: "bg-orange-100 text-orange-700",
  warehouse_manager: "bg-blue-100 text-blue-700",
  sales_person: "bg-purple-100 text-purple-700",
  taster: "bg-teal-100 text-teal-700",
  admin: "bg-stone-900 text-white",
};

const TH_CLASS =
  "text-left bg-stone-50 text-xs font-medium text-stone-500 uppercase tracking-wide px-4 py-3";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function UserTable({ users, onDeactivate }: UserTableProps) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
        No users found.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200">
            <th className={TH_CLASS}>Email</th>
            <th className={TH_CLASS}>Role</th>
            <th className={`${TH_CLASS} text-center`}>Status</th>
            <th className={TH_CLASS}>Joined</th>
            <th className={`${TH_CLASS} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {users.map((user) => {
            const isActive = user.deactivated_at === null;
            return (
              <tr key={user.id} className="hover:bg-stone-50">
                <td className="px-4 py-3 text-stone-900">
                  <div>
                    {user.full_name && (
                      <p className="font-medium">{user.full_name}</p>
                    )}
                    <p className={user.full_name ? "text-xs text-stone-500" : "font-medium"}>
                      {user.email}
                    </p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_COLORS[user.role]}`}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {isActive ? (
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                      Deactivated
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-stone-500 tabular-nums">
                  {formatDate(user.created_at)}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    disabled={!isActive}
                    onClick={() => onDeactivate(user.id, user.email)}
                    className="text-xs text-red-600 hover:text-red-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                  >
                    Deactivate
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
