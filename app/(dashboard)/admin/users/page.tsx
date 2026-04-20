import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminUsersClient from "@/app/components/admin/AdminUsersClient";
import type { Profile } from "@/lib/types";

export default async function AdminUsersPage() {
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  const { data: rawUsers } = await supabase
    .from("profiles")
    .select(
      "id, roastery_id, email, full_name, role, deactivated_at, created_at"
    )
    .eq("roastery_id", roasteryId)
    .order("created_at", { ascending: true });

  const users = (rawUsers ?? []) as Profile[];

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-stone-900">User Management</h1>
        <p className="text-sm text-stone-500 mt-0.5">
          Invite team members and manage their access.
        </p>
      </div>

      <AdminUsersClient initialUsers={users} />
    </div>
  );
}
