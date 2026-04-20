"use client";

import { useState } from "react";
import { createOrderSchema } from "@/lib/schemas";
import type { CreateOrderRequest } from "@/lib/schemas";

interface OrderFormProps {
  lotOptions: { id: string; origin: string; current_weight_kg: number }[];
  onSubmit: (data: CreateOrderRequest) => Promise<void>;
}

type UIState = "idle" | "submitting" | "success";

interface FormErrors {
  [key: string]: string | undefined;
}

const INPUT_CLASS =
  "w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/20";
const LABEL_CLASS = "text-sm font-medium text-stone-700";
const ERROR_CLASS = "text-xs text-red-600 mt-0.5";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  customer_name: "",
  lot_id: "",
  quantity_bags: "",
  quantity_kg: "",
  due_date: today(),
  notes: "",
};

type FormFields = typeof EMPTY_FORM;

export default function OrderForm({ lotOptions, onSubmit }: OrderFormProps) {
  const [fields, setFields] = useState<FormFields>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [uiState, setUiState] = useState<UIState>("idle");

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined, _form: undefined }));
  }

  function buildPayload(): Record<string, unknown> {
    return {
      customer_name: fields.customer_name,
      lot_id: fields.lot_id || undefined,
      quantity_bags:
        fields.quantity_bags === "" ? null : Number(fields.quantity_bags),
      quantity_kg:
        fields.quantity_kg === "" ? null : Number(fields.quantity_kg),
      due_date: fields.due_date,
      notes: fields.notes || undefined,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const result = createOrderSchema.safeParse(buildPayload());

    if (!result.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string") {
          fieldErrors[key] = issue.message;
        } else {
          // Refinement error (at least one quantity)
          fieldErrors._form = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setUiState("submitting");
    try {
      await onSubmit(result.data);
      setUiState("success");
    } catch {
      setErrors({ _form: "Failed to create order. Please try again." });
      setUiState("idle");
    }
  }

  function handleCreateAnother() {
    setFields(EMPTY_FORM);
    setErrors({});
    setUiState("idle");
  }

  if (uiState === "success") {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <div className="mb-2 text-lg font-semibold text-stone-900">Order created</div>
        <p className="text-sm text-stone-500 mb-6">
          The order has been added to the board.
        </p>
        <button
          onClick={handleCreateAnother}
          className="bg-stone-900 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-stone-700"
        >
          Create another order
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

      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-stone-900 mb-4">Order Details</h2>
        <div className="grid grid-cols-2 gap-4">
          {/* Customer Name */}
          <div className="col-span-2">
            <label htmlFor="customer_name" className={LABEL_CLASS}>
              Customer Name <span className="text-red-500">*</span>
            </label>
            <input
              id="customer_name"
              name="customer_name"
              type="text"
              value={fields.customer_name}
              onChange={handleChange}
              placeholder="e.g. Café del Sur"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.customer_name && (
              <p className={ERROR_CLASS}>{errors.customer_name}</p>
            )}
          </div>

          {/* Coffee / Lot */}
          <div className="col-span-2">
            <label htmlFor="lot_id" className={LABEL_CLASS}>
              Coffee Lot <span className="text-red-500">*</span>
            </label>
            <select
              id="lot_id"
              name="lot_id"
              value={fields.lot_id}
              onChange={handleChange}
              className={`${INPUT_CLASS} mt-1`}
            >
              <option value="">Select a lot…</option>
              {lotOptions.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.origin} ({lot.current_weight_kg.toFixed(1)} kg available)
                </option>
              ))}
            </select>
            {errors.lot_id && <p className={ERROR_CLASS}>{errors.lot_id}</p>}
          </div>

          {/* Quantity Bags */}
          <div>
            <label htmlFor="quantity_bags" className={LABEL_CLASS}>
              Quantity (bags){" "}
              <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <input
              id="quantity_bags"
              name="quantity_bags"
              type="number"
              min="1"
              step="1"
              value={fields.quantity_bags}
              onChange={handleChange}
              placeholder="0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.quantity_bags && (
              <p className={ERROR_CLASS}>{errors.quantity_bags}</p>
            )}
          </div>

          {/* Quantity Kg */}
          <div>
            <label htmlFor="quantity_kg" className={LABEL_CLASS}>
              Quantity (kg){" "}
              <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <input
              id="quantity_kg"
              name="quantity_kg"
              type="number"
              min="0.1"
              step="0.1"
              value={fields.quantity_kg}
              onChange={handleChange}
              placeholder="0.0"
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.quantity_kg && (
              <p className={ERROR_CLASS}>{errors.quantity_kg}</p>
            )}
          </div>

          {/* Due Date */}
          <div>
            <label htmlFor="due_date" className={LABEL_CLASS}>
              Due Date <span className="text-red-500">*</span>
            </label>
            <input
              id="due_date"
              name="due_date"
              type="date"
              value={fields.due_date}
              onChange={handleChange}
              className={`${INPUT_CLASS} mt-1`}
            />
            {errors.due_date && <p className={ERROR_CLASS}>{errors.due_date}</p>}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-stone-900 mb-4">Notes</h2>
        <label htmlFor="notes" className={LABEL_CLASS}>
          Notes <span className="text-stone-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          value={fields.notes}
          onChange={handleChange}
          placeholder="Special instructions, delivery details…"
          className={`${INPUT_CLASS} mt-1 resize-none`}
        />
        {errors.notes && <p className={ERROR_CLASS}>{errors.notes}</p>}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={uiState === "submitting"}
          className="bg-stone-900 text-white rounded-xl px-6 py-2.5 text-sm font-medium hover:bg-stone-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uiState === "submitting" ? "Creating…" : "Create Order"}
        </button>
      </div>
    </form>
  );
}
