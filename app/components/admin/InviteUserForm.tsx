"use client";

import { useState } from "react";
import { isUserRole } from "@/lib/types";
import type { UserRole } from "@/lib/types";

interface InviteUserFormProps {
  onInvite: (email: string, role: UserRole) => Promise<void>;
}

type UIState = "idle" | "submitting" | "success";

const ROLES: { value: UserRole; label: string }[] = [
  { value: "head_roaster", label: "Head Roaster" },
  { value: "warehouse_manager", label: "Warehouse Manager" },
  { value: "sales_person", label: "Sales Person" },
  { value: "taster", label: "Taster" },
  { value: "admin", label: "Admin" },
];

const INPUT_CLASS =
  "w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/20";
const LABEL_CLASS = "text-sm font-medium text-stone-700";
const ERROR_CLASS = "text-xs text-red-600 mt-0.5";

export default function InviteUserForm({ onInvite }: InviteUserFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("taster");
  const [error, setError] = useState<string | null>(null);
  const [uiState, setUiState] = useState<UIState>("idle");
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null);

  function isValidEmail(val: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!isValidEmail(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setUiState("submitting");
    try {
      await onInvite(email.trim(), role);
      setInvitedEmail(email.trim());
      setEmail("");
      setRole("taster");
      setUiState("success");
    } catch {
      setError("Failed to send invite. Please try again.");
      setUiState("idle");
    }
  }

  function handleSendAnother() {
    setInvitedEmail(null);
    setUiState("idle");
  }

  if (uiState === "success" && invitedEmail) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-center">
        <p className="text-sm font-medium text-stone-900 mb-1">Invite sent!</p>
        <p className="text-sm text-stone-500 mb-4">
          An invitation email has been sent to{" "}
          <span className="font-medium text-stone-700">{invitedEmail}</span>.
        </p>
        <button
          onClick={handleSendAnother}
          className="text-sm text-stone-600 hover:text-stone-900 underline"
        >
          Invite another user
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6">
      <h2 className="text-base font-semibold text-stone-900 mb-4">Invite User</h2>
      <form onSubmit={handleSubmit} noValidate className="flex items-end gap-3">
        <div className="flex-1">
          <label htmlFor="invite_email" className={LABEL_CLASS}>
            Email
          </label>
          <input
            id="invite_email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="colleague@example.com"
            className={`${INPUT_CLASS} mt-1`}
          />
          {error && <p className={ERROR_CLASS}>{error}</p>}
        </div>

        <div className="w-44">
          <label htmlFor="invite_role" className={LABEL_CLASS}>
            Role
          </label>
          <select
            id="invite_role"
            value={role}
            onChange={(e) => {
              const val = e.target.value;
              if (isUserRole(val)) setRole(val);
            }}
            className={`${INPUT_CLASS} mt-1`}
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={uiState === "submitting"}
          className="h-9 bg-stone-900 text-white rounded-xl px-4 text-sm font-medium hover:bg-stone-700 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          {uiState === "submitting" ? "Sending…" : "Send Invite"}
        </button>
      </form>
    </div>
  );
}
