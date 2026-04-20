"use client";

import { useState } from "react";
import { addLotSchema } from "@/lib/schemas";
import type { AddLotRequest } from "@/lib/schemas";

interface AddLotFormProps {
  onSubmit: (data: AddLotRequest) => Promise<void>;
  onCancel: () => void;
}

type FormState = "idle" | "submitting" | "success";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20";

const LABEL_CLASS = "block text-sm font-medium text-slate-700 mb-1";

export default function AddLotForm({ onSubmit, onCancel }: AddLotFormProps) {
  const [formState, setFormState] = useState<FormState>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Controlled fields
  const [origin, setOrigin] = useState("");
  const [farmProducer, setFarmProducer] = useState("");
  const [processingMethod, setProcessingMethod] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [bagCount, setBagCount] = useState("");
  const [weightPerBag, setWeightPerBag] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("100");

  const parsedBagCount = parseInt(bagCount, 10);
  const parsedWeightPerBag = parseFloat(weightPerBag);
  const totalWeight =
    Number.isFinite(parsedBagCount) && Number.isFinite(parsedWeightPerBag)
      ? parsedBagCount * parsedWeightPerBag
      : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    const raw = {
      origin,
      farm_producer: farmProducer || undefined,
      processing_method: processingMethod,
      purchase_date: purchaseDate,
      bag_count: parseInt(bagCount, 10),
      weight_per_bag_kg: parseFloat(weightPerBag),
      low_stock_threshold_kg: parseFloat(lowStockThreshold),
    };

    const parsed = addLotSchema.safeParse(raw);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string") {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setFormState("submitting");
    try {
      await onSubmit(parsed.data);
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
          Lot added successfully!
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
    >
      <h2 className="text-lg font-semibold text-slate-900">Add New Lot</h2>

      {errors._form && (
        <p className="text-sm text-red-600">{errors._form}</p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={LABEL_CLASS} htmlFor="origin">
            Origin <span className="text-red-500">*</span>
          </label>
          <input
            id="origin"
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. Ethiopia"
          />
          {errors.origin && (
            <p className="mt-1 text-xs text-red-600">{errors.origin}</p>
          )}
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="farm_producer">
            Farm / Producer
          </label>
          <input
            id="farm_producer"
            type="text"
            value={farmProducer}
            onChange={(e) => setFarmProducer(e.target.value)}
            className={INPUT_CLASS}
            placeholder="Optional"
          />
          {errors.farm_producer && (
            <p className="mt-1 text-xs text-red-600">{errors.farm_producer}</p>
          )}
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="processing_method">
            Processing Method <span className="text-red-500">*</span>
          </label>
          <input
            id="processing_method"
            type="text"
            value={processingMethod}
            onChange={(e) => setProcessingMethod(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. Washed"
          />
          {errors.processing_method && (
            <p className="mt-1 text-xs text-red-600">
              {errors.processing_method}
            </p>
          )}
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="purchase_date">
            Purchase Date <span className="text-red-500">*</span>
          </label>
          <input
            id="purchase_date"
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className={INPUT_CLASS}
          />
          {errors.purchase_date && (
            <p className="mt-1 text-xs text-red-600">{errors.purchase_date}</p>
          )}
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="bag_count">
            Bag Count <span className="text-red-500">*</span>
          </label>
          <input
            id="bag_count"
            type="number"
            min="1"
            step="1"
            value={bagCount}
            onChange={(e) => setBagCount(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. 10"
          />
          {errors.bag_count && (
            <p className="mt-1 text-xs text-red-600">{errors.bag_count}</p>
          )}
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="weight_per_bag_kg">
            Weight per Bag (kg) <span className="text-red-500">*</span>
          </label>
          <input
            id="weight_per_bag_kg"
            type="number"
            min="0.1"
            step="0.1"
            value={weightPerBag}
            onChange={(e) => setWeightPerBag(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. 60"
          />
          {errors.weight_per_bag_kg && (
            <p className="mt-1 text-xs text-red-600">
              {errors.weight_per_bag_kg}
            </p>
          )}
        </div>
      </div>

      {/* Live total weight preview */}
      {totalWeight !== null && (
        <p className="text-sm text-slate-600">
          Total Weight:{" "}
          <span className="font-semibold text-slate-900">
            {totalWeight.toFixed(1)} kg
          </span>
        </p>
      )}

      <div className="max-w-xs">
        <label className={LABEL_CLASS} htmlFor="low_stock_threshold_kg">
          Low-Stock Alert Threshold (kg) <span className="text-red-500">*</span>
        </label>
        <input
          id="low_stock_threshold_kg"
          type="number"
          min="1"
          step="1"
          value={lowStockThreshold}
          onChange={(e) => setLowStockThreshold(e.target.value)}
          className={INPUT_CLASS}
        />
        {errors.low_stock_threshold_kg && (
          <p className="mt-1 text-xs text-red-600">
            {errors.low_stock_threshold_kg}
          </p>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={formState === "submitting"}
          className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {formState === "submitting" ? "Adding…" : "Add Lot"}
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
