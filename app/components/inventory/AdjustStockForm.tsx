"use client";

import { useState } from "react";
import { adjustStockSchema } from "@/lib/schemas";

interface AdjustStockFormProps {
  lotId: string;
  currentWeightKg: number;
  onSubmit: (delta: number, reason: string) => Promise<void>;
  onCancel: () => void;
}

type FormState = "idle" | "submitting" | "success";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20";

const LABEL_CLASS = "block text-sm font-medium text-slate-700 mb-1";

export default function AdjustStockForm({
  lotId: _lotId,
  currentWeightKg,
  onSubmit,
  onCancel,
}: AdjustStockFormProps) {
  const [formState, setFormState] = useState<FormState>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deltaStr, setDeltaStr] = useState("");
  const [reason, setReason] = useState("");

  const delta = parseFloat(deltaStr);
  const newWeight = Number.isFinite(delta) ? currentWeightKg + delta : null;
  const wouldGoNegative = newWeight !== null && newWeight < 0;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    const parsed = adjustStockSchema.safeParse({
      delta_kg: Number.isFinite(delta) ? delta : undefined,
      reason,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string") {
          fieldErrors[key] = issue.message;
        } else {
          // Root-level refinement error (e.g. delta === 0)
          fieldErrors.delta_kg = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    if (wouldGoNegative) {
      setErrors({ delta_kg: "Result cannot be negative." });
      return;
    }

    setFormState("submitting");
    try {
      await onSubmit(parsed.data.delta_kg, parsed.data.reason);
      setFormState("success");
    } catch {
      setFormState("idle");
      setErrors({ _form: "Something went wrong. Please try again." });
    }
  }

  if (formState === "success") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
        <p className="text-sm font-medium text-green-700">
          Stock adjusted successfully!
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
    >
      <h2 className="text-lg font-semibold text-slate-900">Adjust Stock</h2>

      {errors._form && (
        <p className="text-sm text-red-600">{errors._form}</p>
      )}

      <div>
        <label className={LABEL_CLASS} htmlFor="delta_kg">
          Adjustment (kg)
          <span className="ml-1 font-normal text-slate-500">
            — positive to add, negative to remove
          </span>
        </label>
        <input
          id="delta_kg"
          type="number"
          step="0.1"
          value={deltaStr}
          onChange={(e) => setDeltaStr(e.target.value)}
          className={INPUT_CLASS}
          placeholder="e.g. -5 or +20"
        />
        {errors.delta_kg && (
          <p className="mt-1 text-xs text-red-600">{errors.delta_kg}</p>
        )}
      </div>

      {/* Live preview */}
      {newWeight !== null && (
        <p
          className={`text-sm font-medium ${
            wouldGoNegative ? "text-red-600" : "text-slate-700"
          }`}
        >
          New stock:{" "}
          <span
            className={
              wouldGoNegative ? "text-red-700 font-semibold" : "text-slate-900 font-semibold"
            }
          >
            {newWeight.toFixed(1)} kg
          </span>
          {wouldGoNegative && (
            <span className="ml-2 text-red-600">
              — cannot go below zero
            </span>
          )}
        </p>
      )}

      <div>
        <label className={LABEL_CLASS} htmlFor="reason">
          Reason <span className="text-red-500">*</span>
        </label>
        <textarea
          id="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className={INPUT_CLASS}
          placeholder="Describe why the stock is being adjusted…"
        />
        {errors.reason && (
          <p className="mt-1 text-xs text-red-600">{errors.reason}</p>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={formState === "submitting" || wouldGoNegative}
          className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {formState === "submitting" ? "Saving…" : "Save Adjustment"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={formState === "submitting"}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
