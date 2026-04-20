"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type UIState = "idle" | "loading" | "error";

export default function AcceptInvitePage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [uiState, setUiState] = useState<UIState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!password || !confirmPassword) {
      setErrorMessage("Both password fields are required.");
      setUiState("error");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      setUiState("error");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      setUiState("error");
      return;
    }

    setUiState("loading");
    setErrorMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMessage("Could not set password. Please try again.");
      setUiState("error");
      return;
    }

    router.push("/dashboard");
  }

  return (
    <div className="w-full max-w-sm">
      {/* Brand */}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold text-stone-900 tracking-tight">
          Roastery OS
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Set your password to complete account setup
        </p>
      </div>

      {/* Card */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-8">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-stone-700 mb-1.5"
            >
              New password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={uiState === "loading"}
              placeholder="Min. 8 characters"
              className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 shadow-xs focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium text-stone-700 mb-1.5"
            >
              Confirm password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={uiState === "loading"}
              placeholder="Repeat your password"
              className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 shadow-xs focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Inline error */}
          {uiState === "error" && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {errorMessage}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={uiState === "loading"}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-900/30 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {uiState === "loading" ? (
              <>
                <Spinner />
                Setting password...
              </>
            ) : (
              "Set password and continue"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
