"use client";

import { useState } from "react";
import { createCuppingSessionSchema } from "@/lib/schemas";
import type { CreateCuppingSessionRequest } from "@/lib/schemas";

interface CuppingFormProps {
  roastOptions: { id: string; coffee_origin: string; date: string }[];
  onSubmit: (data: CreateCuppingSessionRequest) => Promise<void>;
}

type UIState = "idle" | "submitting" | "success";

interface FormErrors {
  [key: string]: string | undefined;
}

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20";
const LABEL_CLASS = "text-sm font-medium text-slate-700";
const ERROR_CLASS = "text-xs text-red-600 mt-0.5";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

const SCA_ATTRIBUTES = [
  { key: "fragrance_aroma", label: "Fragrance / Aroma" },
  { key: "flavor", label: "Flavor" },
  { key: "aftertaste", label: "Aftertaste" },
  { key: "acidity", label: "Acidity" },
  { key: "body", label: "Body" },
  { key: "balance", label: "Balance" },
  { key: "sweetness", label: "Sweetness" },
  { key: "clean_cup", label: "Clean Cup" },
  { key: "uniformity", label: "Uniformity" },
  { key: "overall", label: "Overall" },
] as const;

type ScoreKey = (typeof SCA_ATTRIBUTES)[number]["key"];

interface FormScores {
  fragrance_aroma: string;
  flavor: string;
  aftertaste: string;
  acidity: string;
  body: string;
  balance: string;
  sweetness: string;
  clean_cup: string;
  uniformity: string;
  overall: string;
}

const EMPTY_SCORES: FormScores = {
  fragrance_aroma: "",
  flavor: "",
  aftertaste: "",
  acidity: "",
  body: "",
  balance: "",
  sweetness: "",
  clean_cup: "",
  uniformity: "",
  overall: "",
};

export default function CuppingForm({ roastOptions, onSubmit }: CuppingFormProps) {
  const [roastRecordId, setRoastRecordId] = useState("");
  const [sessionDate, setSessionDate] = useState(today());
  const [tastingNotes, setTastingNotes] = useState("");
  const [scores, setScores] = useState<FormScores>(EMPTY_SCORES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [uiState, setUiState] = useState<UIState>("idle");

  function handleScoreChange(key: ScoreKey, value: string) {
    setScores((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [`scores.${key}`]: undefined }));
  }

  function buildPayload(): Record<string, unknown> {
    const builtScores: Record<string, number | undefined> = {};
    for (const attr of SCA_ATTRIBUTES) {
      builtScores[attr.key] = scores[attr.key] === "" ? undefined : Number(scores[attr.key]);
    }
    return {
      roast_record_id: roastRecordId || undefined,
      session_date: sessionDate,
      tasting_notes: tastingNotes || undefined,
      scores: builtScores,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const result = createCuppingSessionSchema.safeParse(buildPayload());

    if (!result.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join(".");
        if (key) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setUiState("submitting");
    try {
      await onSubmit(result.data);
      setUiState("success");
    } catch {
      setErrors({ _form: "Failed to save session. Please try again." });
      setUiState("idle");
    }
  }

  function handleLogAnother() {
    setRoastRecordId("");
    setSessionDate(today());
    setTastingNotes("");
    setScores(EMPTY_SCORES);
    setErrors({});
    setUiState("idle");
  }

  if (uiState === "success") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mb-2 text-lg font-semibold text-slate-900">
          Session saved
        </div>
        <p className="text-sm text-slate-500 mb-6">
          The cupping session has been recorded successfully.
        </p>
        <button
          onClick={handleLogAnother}
          className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700"
        >
          Log another session
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {errors._form && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors._form}
        </div>
      )}

      {/* Roast + Date */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Session Info</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label htmlFor="roast_record_id" className={LABEL_CLASS}>
              Roast Record <span className="text-red-500">*</span>
            </label>
            <select
              id="roast_record_id"
              value={roastRecordId}
              onChange={(e) => {
                setRoastRecordId(e.target.value);
                setErrors((prev) => ({ ...prev, roast_record_id: undefined }));
              }}
              className={`${INPUT_CLASS} mt-1`}
            >
              <option value="">Select a roast…</option>
              {roastOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.coffee_origin} ({r.date})
                </option>
              ))}
            </select>
            {errors.roast_record_id && (
              <p className={ERROR_CLASS}>{errors.roast_record_id}</p>
            )}
          </div>

          <div>
            <label htmlFor="session_date" className={LABEL_CLASS}>
              Session Date <span className="text-red-500">*</span>
            </label>
            <input
              id="session_date"
              type="date"
              value={sessionDate}
              onChange={(e) => {
                setSessionDate(e.target.value);
                setErrors((prev) => ({ ...prev, session_date: undefined }));
              }}
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.session_date && (
              <p className={ERROR_CLASS}>{errors.session_date}</p>
            )}
          </div>
        </div>
      </div>

      {/* SCA Scores */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">SCA Scores</h2>
        <p className="text-sm text-slate-500 mb-4">Rate each attribute from 1 (low) to 10 (high).</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {SCA_ATTRIBUTES.map((attr) => (
            <div key={attr.key}>
              <label htmlFor={`score_${attr.key}`} className={LABEL_CLASS}>
                {attr.label} <span className="text-red-500">*</span>
              </label>
              <input
                id={`score_${attr.key}`}
                type="number"
                min="1"
                max="10"
                step="1"
                value={scores[attr.key]}
                onChange={(e) => handleScoreChange(attr.key, e.target.value)}
                placeholder="1–10"
                className={`${INPUT_CLASS} mt-1`}
              />
              {errors[`scores.${attr.key}`] && (
                <p className={ERROR_CLASS}>{errors[`scores.${attr.key}`]}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tasting Notes */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Tasting Notes</h2>
        <label htmlFor="tasting_notes" className={LABEL_CLASS}>
          Notes <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="tasting_notes"
          rows={4}
          value={tastingNotes}
          onChange={(e) => setTastingNotes(e.target.value)}
          placeholder="Describe the flavors, aromas, and overall impression…"
          className={`${INPUT_CLASS} mt-1 resize-none`}
        />
        {errors.tasting_notes && (
          <p className={ERROR_CLASS}>{errors.tasting_notes}</p>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={uiState === "submitting"}
          className="bg-slate-900 text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uiState === "submitting" ? "Saving…" : "Save Session"}
        </button>
      </div>
    </form>
  );
}
