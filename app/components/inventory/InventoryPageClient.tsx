"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import InventoryTable from "@/app/components/inventory/InventoryTable";
import AddLotForm from "@/app/components/inventory/AddLotForm";
import type { InventoryLot, UserRole } from "@/lib/types";
import type { AddLotRequest } from "@/lib/schemas";

interface InventoryPageClientProps {
  initialLots: (InventoryLot & { current_weight_lb: number })[];
  userRole: UserRole;
}

const CAN_WRITE: UserRole[] = ["warehouse_manager", "admin"];

function withLb(lot: InventoryLot): InventoryLot & { current_weight_lb: number } {
  return { ...lot, current_weight_lb: lot.current_weight_kg * 2.20462 };
}

export default function InventoryPageClient({
  initialLots,
  userRole,
}: InventoryPageClientProps) {
  const router = useRouter();
  const [lots, setLots] = useState<(InventoryLot & { current_weight_lb: number })[]>(initialLots);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const canWrite = CAN_WRITE.includes(userRole);

  const refreshLots = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/inventory/lots");
      if (!res.ok) throw new Error("Failed to fetch lots");
      const data: InventoryLot[] = await res.json();
      setLots(data.map(withLb));
    } catch {
      // Keep existing data on error
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleAddLot(data: AddLotRequest) {
    const res = await fetch("/api/inventory/lots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body: { error?: string } = await res.json().catch(() => ({}));
      throw new Error(body.error ?? "Failed to add lot");
    }
    // Refresh list after success — AddLotForm shows success state, then we close
    await refreshLots();
  }

  function handleRowClick(id: string) {
    router.push(`/inventory/${id}`);
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Inventory</h1>
        {canWrite && !showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700"
          >
            Add New Lot
          </button>
        )}
      </div>

      {loading && (
        <p className="text-sm text-slate-500">Refreshing…</p>
      )}

      {showAddForm && (
        <AddLotForm
          onSubmit={handleAddLot}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      <InventoryTable
        lots={lots}
        userRole={userRole}
        onRowClick={handleRowClick}
      />
    </div>
  );
}
