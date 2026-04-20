"use client";

import Link from "next/link";
import type { StockMovement } from "@/lib/types";

interface StockHistoryLogProps {
  movements: StockMovement[];
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  const day = String(date.getDate()).padStart(2, "0");
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year} ${hours}:${minutes}`;
}

export default function StockHistoryLog({ movements }: StockHistoryLogProps) {
  if (movements.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white px-6 py-10 text-center text-sm text-stone-500">
        No stock movements recorded.
      </div>
    );
  }

  // Newest first
  const sorted = [...movements].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200">
            <th className="text-left bg-stone-50 text-xs font-medium text-stone-500 uppercase tracking-wide px-4 py-3">
              Timestamp
            </th>
            <th className="text-right bg-stone-50 text-xs font-medium text-stone-500 uppercase tracking-wide px-4 py-3">
              Adjustment
            </th>
            <th className="text-left bg-stone-50 text-xs font-medium text-stone-500 uppercase tracking-wide px-4 py-3">
              Source
            </th>
            <th className="text-left bg-stone-50 text-xs font-medium text-stone-500 uppercase tracking-wide px-4 py-3">
              Reason
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {sorted.map((movement) => {
            const isPositive = movement.delta_kg > 0;
            const deltaLabel = isPositive
              ? `+${movement.delta_kg.toFixed(1)} kg`
              : `${movement.delta_kg.toFixed(1)} kg`;

            let sourceNode: React.ReactNode;
            if (movement.source === "roast" && movement.roast_record_id) {
              sourceNode = (
                <Link
                  href={`/roasting/${movement.roast_record_id}`}
                  className="text-stone-700 underline underline-offset-2 hover:text-stone-900"
                  onClick={(e) => e.stopPropagation()}
                >
                  Roast batch
                </Link>
              );
            } else if (movement.source === "manual") {
              sourceNode = (
                <span className="text-stone-500">Manual adjustment</span>
              );
            } else {
              sourceNode = (
                <span className="text-stone-500">Initial stock</span>
              );
            }

            return (
              <tr key={movement.id} className="border-t border-stone-100">
                <td className="px-4 py-3 text-stone-500 tabular-nums whitespace-nowrap">
                  {formatTimestamp(movement.created_at)}
                </td>
                <td
                  className={`px-4 py-3 text-right tabular-nums font-medium whitespace-nowrap ${
                    isPositive ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {deltaLabel}
                </td>
                <td className="px-4 py-3">{sourceNode}</td>
                <td className="px-4 py-3 text-stone-700">{movement.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
