"use client";

import type { InventoryLot, UserRole } from "@/lib/types";

interface InventoryTableProps {
  lots: (InventoryLot & { current_weight_lb: number })[];
  userRole: UserRole;
  onRowClick: (id: string) => void;
}

const TH_CLASS =
  "text-left bg-slate-50 text-xs font-medium text-slate-500 uppercase tracking-wide px-4 py-3";

export default function InventoryTable({
  lots,
  userRole: _userRole,
  onRowClick,
}: InventoryTableProps) {
  if (lots.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
        No inventory lots recorded yet.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200">
            <th className={TH_CLASS}>Origin</th>
            <th className={TH_CLASS}>Farm / Producer</th>
            <th className={TH_CLASS}>Processing</th>
            <th className={`${TH_CLASS} text-right`}>Current Stock</th>
            <th className={`${TH_CLASS} text-right`}>Bags Remaining</th>
            <th className={`${TH_CLASS} text-center`}>Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {lots.map((lot) => {
            const bagsRemaining = Math.floor(
              lot.current_weight_kg / lot.weight_per_bag_kg
            );
            const isLowStock =
              lot.current_weight_kg < lot.low_stock_threshold_kg;

            return (
              <tr
                key={lot.id}
                onClick={() => onRowClick(lot.id)}
                className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 text-slate-900 font-medium">
                  {lot.origin}
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {lot.farm_producer ?? "—"}
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {lot.processing_method}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-900">
                  {lot.current_weight_kg.toFixed(1)} kg /{" "}
                  {lot.current_weight_lb.toFixed(1)} lb
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                  {bagsRemaining}
                </td>
                <td className="px-4 py-3 text-center">
                  {isLowStock ? (
                    <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                      Low stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                      OK
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
