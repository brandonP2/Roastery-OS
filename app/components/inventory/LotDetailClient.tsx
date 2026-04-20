"use client";

import { useState } from "react";
import AdjustStockForm from "@/app/components/inventory/AdjustStockForm";
import StockHistoryLog from "@/app/components/inventory/StockHistoryLog";
import type { InventoryLot, StockMovement, UserRole } from "@/lib/types";

interface LotDetailClientProps {
  lot: InventoryLot & { current_weight_lb: number };
  initialMovements: StockMovement[];
  userRole: UserRole;
}

const CAN_WRITE: UserRole[] = ["warehouse_manager", "admin"];

const FIELD_CLASS = "text-sm font-medium text-stone-700";
const VALUE_CLASS = "text-sm text-stone-900 mt-0.5";

export default function LotDetailClient({
  lot: initialLot,
  initialMovements,
  userRole,
}: LotDetailClientProps) {
  const [lot, setLot] = useState<InventoryLot & { current_weight_lb: number }>(initialLot);
  const [movements, setMovements] = useState<StockMovement[]>(initialMovements);
  const [showAdjustForm, setShowAdjustForm] = useState(false);

  // Threshold inline edit state
  const [thresholdStr, setThresholdStr] = useState(
    String(lot.low_stock_threshold_kg)
  );
  const [thresholdSaving, setThresholdSaving] = useState(false);
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [thresholdSaved, setThresholdSaved] = useState(false);

  const canWrite = CAN_WRITE.includes(userRole);
  const isLowStock = lot.current_weight_kg < lot.low_stock_threshold_kg;
  const bagsRemaining = Math.floor(lot.current_weight_kg / lot.weight_per_bag_kg);

  async function handleSaveThreshold() {
    setThresholdError(null);
    setThresholdSaved(false);
    const value = parseFloat(thresholdStr);
    if (!Number.isFinite(value) || value <= 0) {
      setThresholdError("Must be a positive number.");
      return;
    }
    setThresholdSaving(true);
    try {
      const res = await fetch(`/api/inventory/lots/${lot.id}/threshold`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ low_stock_threshold_kg: value }),
      });
      if (!res.ok) {
        const body: { error?: string } = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to save threshold");
      }
      setLot((prev) => ({ ...prev, low_stock_threshold_kg: value }));
      setThresholdSaved(true);
    } catch (err) {
      setThresholdError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setThresholdSaving(false);
    }
  }

  async function handleAdjustStock(delta: number, reason: string) {
    const res = await fetch(`/api/inventory/lots/${lot.id}/adjust`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta_kg: delta, reason }),
    });
    if (!res.ok) {
      const body: { error?: string } = await res.json().catch(() => ({}));
      throw new Error(body.error ?? "Failed to adjust stock");
    }

    // Refresh movements + lot weight
    const [movRes, lotRes] = await Promise.all([
      fetch(`/api/inventory/lots/${lot.id}/movements`),
      fetch(`/api/inventory/lots/${lot.id}`),
    ]);

    if (movRes.ok) {
      const movData: StockMovement[] = await movRes.json();
      setMovements(movData);
    }
    if (lotRes.ok) {
      const lotData: InventoryLot = await lotRes.json();
      setLot({
        ...lotData,
        current_weight_lb: lotData.current_weight_kg * 2.20462,
      });
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Lot detail card */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-lg font-semibold text-stone-900">Lot Details</h2>
          {isLowStock && (
            <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              Low stock
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-x-8 gap-y-5">
          <div>
            <p className={FIELD_CLASS}>Origin</p>
            <p className={VALUE_CLASS}>{lot.origin}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Farm / Producer</p>
            <p className={VALUE_CLASS}>{lot.farm_producer ?? "—"}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Processing Method</p>
            <p className={VALUE_CLASS}>{lot.processing_method}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Purchase Date</p>
            <p className={VALUE_CLASS}>{lot.purchase_date}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Bag Count</p>
            <p className={VALUE_CLASS}>{lot.bag_count}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Weight per Bag</p>
            <p className={VALUE_CLASS}>{lot.weight_per_bag_kg.toFixed(1)} kg</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Initial Total Weight</p>
            <p className={VALUE_CLASS}>
              {lot.initial_total_weight_kg.toFixed(1)} kg
            </p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Current Stock</p>
            <p className={VALUE_CLASS}>
              {lot.current_weight_kg.toFixed(1)} kg /{" "}
              {lot.current_weight_lb.toFixed(1)} lb
            </p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Bags Remaining</p>
            <p className={VALUE_CLASS}>{bagsRemaining}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Low-Stock Threshold</p>
            <p className={VALUE_CLASS}>{lot.low_stock_threshold_kg} kg</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Added</p>
            <p className={VALUE_CLASS}>
              {new Date(lot.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Threshold setting — write roles only */}
      {canWrite && (
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-stone-900 mb-4">
            Low-Stock Alert Threshold
          </h2>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min="1"
              step="1"
              value={thresholdStr}
              onChange={(e) => {
                setThresholdStr(e.target.value);
                setThresholdSaved(false);
              }}
              className="w-32 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/20"
              aria-label="Low-stock threshold (kg)"
            />
            <span className="text-sm text-stone-500">kg</span>
            <button
              onClick={handleSaveThreshold}
              disabled={thresholdSaving}
              className="bg-stone-900 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-stone-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {thresholdSaving ? "Saving…" : "Save"}
            </button>
            {thresholdSaved && (
              <span className="text-sm text-green-700 font-medium">Saved!</span>
            )}
          </div>
          {thresholdError && (
            <p className="mt-2 text-sm text-red-600">{thresholdError}</p>
          )}
        </div>
      )}

      {/* Adjust stock — write roles only */}
      {canWrite && (
        <div>
          {showAdjustForm ? (
            <AdjustStockForm
              lotId={lot.id}
              currentWeightKg={lot.current_weight_kg}
              onSubmit={handleAdjustStock}
              onCancel={() => setShowAdjustForm(false)}
            />
          ) : (
            <button
              onClick={() => setShowAdjustForm(true)}
              className="bg-stone-900 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-stone-700"
            >
              Adjust Stock
            </button>
          )}
        </div>
      )}

      {/* Stock history */}
      <div>
        <h2 className="text-lg font-semibold text-stone-900 mb-3">
          Stock History
        </h2>
        <StockHistoryLog movements={movements} />
      </div>
    </div>
  );
}
