"use client";

import { useState } from "react";
import { submitRoastSchema } from "@/lib/schemas";
import type { SubmitRoastRequest } from "@/lib/schemas";

interface RoastFormProps {
  inventoryLots: { id: string; origin: string; farm_producer: string | null }[];
  onSubmit: (data: SubmitRoastRequest) => Promise<string>;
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

const EMPTY_FORM = {
  lot_id: "",
  date: today(),
  coffee_origin: "",
  processing_method: "",
  green_weight_kg: "",
  roaster_used: "",
  charge_temp_c: "",
  turning_point_min: "",
  first_crack_min: "",
  drop_time_min: "",
  drop_temp_c: "",
  final_bean_weight_kg: "",
  notes: "",
  flavor_notes: "",
};

type FormFields = typeof EMPTY_FORM;

export default function RoastForm({ inventoryLots, onSubmit }: RoastFormProps) {
  const [fields, setFields] = useState<FormFields>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [uiState, setUiState] = useState<UIState>("idle");
  const [successId, setSuccessId] = useState<string | null>(null);

  function handleLotChange(lotId: string) {
    const lot = inventoryLots.find((l) => l.id === lotId);
    setFields((prev) => ({
      ...prev,
      lot_id: lotId,
      coffee_origin: lot ? lot.origin : prev.coffee_origin,
    }));
  }

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = e.target;
    if (name === "lot_id") {
      handleLotChange(value);
    } else {
      setFields((prev) => ({ ...prev, [name]: value }));
    }
    // Clear field error on change
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function buildPayload(): Record<string, unknown> {
    return {
      lot_id: fields.lot_id,
      date: fields.date,
      coffee_origin: fields.coffee_origin,
      processing_method: fields.processing_method,
      green_weight_kg: fields.green_weight_kg === "" ? undefined : Number(fields.green_weight_kg),
      roaster_used: fields.roaster_used,
      charge_temp_c: fields.charge_temp_c === "" ? undefined : Number(fields.charge_temp_c),
      turning_point_min: fields.turning_point_min === "" ? undefined : Number(fields.turning_point_min),
      first_crack_min: fields.first_crack_min === "" ? undefined : Number(fields.first_crack_min),
      drop_time_min: fields.drop_time_min === "" ? undefined : Number(fields.drop_time_min),
      drop_temp_c: fields.drop_temp_c === "" ? undefined : Number(fields.drop_temp_c),
      final_bean_weight_kg: fields.final_bean_weight_kg === "" ? undefined : Number(fields.final_bean_weight_kg),
      notes: fields.notes || undefined,
      flavor_notes: fields.flavor_notes || undefined,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const result = submitRoastSchema.safeParse(buildPayload());

    if (!result.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string") {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setUiState("submitting");
    try {
      const newId = await onSubmit(result.data);
      setSuccessId(newId);
      setUiState("success");
    } catch {
      setErrors({ _form: "Failed to save roast. Please try again." });
      setUiState("idle");
    }
  }

  function handleLogAnother() {
    setFields(EMPTY_FORM);
    setErrors({});
    setSuccessId(null);
    setUiState("idle");
  }

  if (uiState === "success" && successId) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mb-2 text-lg font-semibold text-slate-900">
          Roast logged!
        </div>
        <div className="mb-6 text-sm text-slate-500">
          ID: <span className="font-mono text-slate-700">{successId}</span>
        </div>
        <button
          onClick={handleLogAnother}
          className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700"
        >
          Log another roast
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

      {/* Section: Origin & Lot */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Origin &amp; Lot
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {/* Lot selector */}
          <div className="col-span-2">
            <label htmlFor="lot_id" className={LABEL_CLASS}>
              Inventory Lot <span className="text-red-500">*</span>
            </label>
            <select
              id="lot_id"
              name="lot_id"
              value={fields.lot_id}
              onChange={handleChange}
              className={`${INPUT_CLASS} mt-1`}
            >
              <option value="">Select a lot…</option>
              {inventoryLots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.origin}
                  {lot.farm_producer ? ` — ${lot.farm_producer}` : ""}
                </option>
              ))}
            </select>
            {errors.lot_id && (
              <p className={ERROR_CLASS}>{errors.lot_id}</p>
            )}
          </div>

          {/* Date */}
          <div>
            <label htmlFor="date" className={LABEL_CLASS}>
              Roast Date <span className="text-red-500">*</span>
            </label>
            <input
              id="date"
              name="date"
              type="date"
              value={fields.date}
              onChange={handleChange}
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.date && <p className={ERROR_CLASS}>{errors.date}</p>}
          </div>

          {/* Coffee origin */}
          <div>
            <label htmlFor="coffee_origin" className={LABEL_CLASS}>
              Coffee Origin <span className="text-red-500">*</span>
            </label>
            <input
              id="coffee_origin"
              name="coffee_origin"
              type="text"
              value={fields.coffee_origin}
              onChange={handleChange}
              placeholder="e.g. Ethiopia Yirgacheffe"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.coffee_origin && (
              <p className={ERROR_CLASS}>{errors.coffee_origin}</p>
            )}
          </div>

          {/* Processing method */}
          <div>
            <label htmlFor="processing_method" className={LABEL_CLASS}>
              Processing Method <span className="text-red-500">*</span>
            </label>
            <input
              id="processing_method"
              name="processing_method"
              type="text"
              value={fields.processing_method}
              onChange={handleChange}
              placeholder="e.g. Washed"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.processing_method && (
              <p className={ERROR_CLASS}>{errors.processing_method}</p>
            )}
          </div>

          {/* Roaster used */}
          <div>
            <label htmlFor="roaster_used" className={LABEL_CLASS}>
              Roaster Used <span className="text-red-500">*</span>
            </label>
            <input
              id="roaster_used"
              name="roaster_used"
              type="text"
              value={fields.roaster_used}
              onChange={handleChange}
              placeholder="e.g. Drum Roaster 1"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.roaster_used && (
              <p className={ERROR_CLASS}>{errors.roaster_used}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section: Weights */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Weights</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="green_weight_kg" className={LABEL_CLASS}>
              Green Weight (kg) <span className="text-red-500">*</span>
            </label>
            <input
              id="green_weight_kg"
              name="green_weight_kg"
              type="number"
              step="0.1"
              min="0"
              value={fields.green_weight_kg}
              onChange={handleChange}
              placeholder="0.0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.green_weight_kg && (
              <p className={ERROR_CLASS}>{errors.green_weight_kg}</p>
            )}
          </div>

          <div>
            <label htmlFor="final_bean_weight_kg" className={LABEL_CLASS}>
              Final Bean Weight (kg) <span className="text-red-500">*</span>
            </label>
            <input
              id="final_bean_weight_kg"
              name="final_bean_weight_kg"
              type="number"
              step="0.1"
              min="0"
              value={fields.final_bean_weight_kg}
              onChange={handleChange}
              placeholder="0.0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.final_bean_weight_kg && (
              <p className={ERROR_CLASS}>{errors.final_bean_weight_kg}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section: Roast Checkpoints */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Roast Checkpoints
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="charge_temp_c" className={LABEL_CLASS}>
              Charge Temp (°C) <span className="text-red-500">*</span>
            </label>
            <input
              id="charge_temp_c"
              name="charge_temp_c"
              type="number"
              step="1"
              min="0"
              value={fields.charge_temp_c}
              onChange={handleChange}
              placeholder="0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.charge_temp_c && (
              <p className={ERROR_CLASS}>{errors.charge_temp_c}</p>
            )}
          </div>

          <div>
            <label htmlFor="turning_point_min" className={LABEL_CLASS}>
              Turning Point (min) <span className="text-red-500">*</span>
            </label>
            <input
              id="turning_point_min"
              name="turning_point_min"
              type="number"
              step="0.1"
              min="0"
              value={fields.turning_point_min}
              onChange={handleChange}
              placeholder="0.0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.turning_point_min && (
              <p className={ERROR_CLASS}>{errors.turning_point_min}</p>
            )}
          </div>

          <div>
            <label htmlFor="first_crack_min" className={LABEL_CLASS}>
              First Crack (min) <span className="text-red-500">*</span>
            </label>
            <input
              id="first_crack_min"
              name="first_crack_min"
              type="number"
              step="0.1"
              min="0"
              value={fields.first_crack_min}
              onChange={handleChange}
              placeholder="0.0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.first_crack_min && (
              <p className={ERROR_CLASS}>{errors.first_crack_min}</p>
            )}
          </div>

          <div>
            <label htmlFor="drop_time_min" className={LABEL_CLASS}>
              Drop Time (min) <span className="text-red-500">*</span>
            </label>
            <input
              id="drop_time_min"
              name="drop_time_min"
              type="number"
              step="0.1"
              min="0"
              value={fields.drop_time_min}
              onChange={handleChange}
              placeholder="0.0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.drop_time_min && (
              <p className={ERROR_CLASS}>{errors.drop_time_min}</p>
            )}
          </div>

          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="drop_temp_c" className={LABEL_CLASS}>
              Drop Temp (°C) <span className="text-red-500">*</span>
            </label>
            <input
              id="drop_temp_c"
              name="drop_temp_c"
              type="number"
              step="1"
              min="0"
              value={fields.drop_temp_c}
              onChange={handleChange}
              placeholder="0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.drop_temp_c && (
              <p className={ERROR_CLASS}>{errors.drop_temp_c}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section: Notes */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Notes</h2>
        <div className="space-y-4">
          <div>
            <label htmlFor="notes" className={LABEL_CLASS}>
              Roast Notes{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              value={fields.notes}
              onChange={handleChange}
              placeholder="Any observations during the roast…"
              className={`${INPUT_CLASS} mt-1 resize-none`}
            />
            {errors.notes && <p className={ERROR_CLASS}>{errors.notes}</p>}
          </div>

          <div>
            <label htmlFor="flavor_notes" className={LABEL_CLASS}>
              Flavor Notes{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="flavor_notes"
              name="flavor_notes"
              rows={3}
              value={fields.flavor_notes}
              onChange={handleChange}
              placeholder="Initial tasting impressions…"
              className={`${INPUT_CLASS} mt-1 resize-none`}
            />
            {errors.flavor_notes && (
              <p className={ERROR_CLASS}>{errors.flavor_notes}</p>
            )}
          </div>
        </div>
      </div>

      {/* Submit */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={uiState === "submitting"}
          className="bg-slate-900 text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uiState === "submitting" ? "Saving…" : "Log Roast"}
        </button>
      </div>
    </form>
  );
}
