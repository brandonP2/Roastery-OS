"use client";

import { useState } from "react";
import UserTable from "@/app/components/admin/UserTable";
import InviteUserForm from "@/app/components/admin/InviteUserForm";
import DeactivateConfirmModal from "@/app/components/admin/DeactivateConfirmModal";
import type { Profile, UserRole } from "@/lib/types";

interface AdminUsersClientProps {
  initialUsers: Profile[];
}

export default function AdminUsersClient({ initialUsers }: AdminUsersClientProps) {
  const [users, setUsers] = useState<Profile[]>(initialUsers);
  const [pendingDeactivate, setPendingDeactivate] = useState<{
    id: string;
    email: string;
  } | null>(null);

  async function handleInvite(email: string, role: UserRole): Promise<void> {
    const res = await fetch("/api/auth/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });

    if (!res.ok) {
      const body: unknown = await res.json().catch(() => ({}));
      const message =
        body !== null &&
        typeof body === "object" &&
        "error" in body &&
        typeof (body as { error: unknown }).error === "string"
          ? (body as { error: string }).error
          : "Failed to send invite.";
      throw new Error(message);
    }
  }

  async function handleDeactivateConfirm(): Promise<void> {
    if (!pendingDeactivate) return;

    const res = await fetch("/api/admin/users/deactivate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: pendingDeactivate.id }),
    });

    if (!res.ok) {
      const body: unknown = await res.json().catch(() => ({}));
      const message =
        body !== null &&
        typeof body === "object" &&
        "error" in body &&
        typeof (body as { error: unknown }).error === "string"
          ? (body as { error: string }).error
          : "Failed to deactivate user.";
      throw new Error(message);
    }

    // Optimistic: mark user as deactivated in local state
    setUsers((prev) =>
      prev.map((u) =>
        u.id === pendingDeactivate.id
          ? { ...u, deactivated_at: new Date().toISOString() }
          : u
      )
    );
    setPendingDeactivate(null);
  }

  return (
    <>
      <UserTable
        users={users}
        onDeactivate={(userId, email) =>
          setPendingDeactivate({ id: userId, email })
        }
      />

      <InviteUserForm onInvite={handleInvite} />

      <DeactivateConfirmModal
        user={pendingDeactivate}
        onConfirm={handleDeactivateConfirm}
        onClose={() => setPendingDeactivate(null)}
      />
    </>
  );
}
