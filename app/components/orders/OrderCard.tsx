import Link from "next/link";
import type { Order, OrderStatus } from "@/lib/types";

interface OrderCardProps {
  order: Order;
  lotLabel: string;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

const STATUS_BADGE: Record<OrderStatus, { label: string; className: string }> = {
  pending: {
    label: "Pending",
    className: "bg-yellow-100 text-yellow-700",
  },
  in_production: {
    label: "In Production",
    className: "bg-blue-100 text-blue-700",
  },
  ready: {
    label: "Ready",
    className: "bg-green-100 text-green-700",
  },
  delivered: {
    label: "Delivered",
    className: "bg-slate-100 text-slate-600",
  },
};

export default function OrderCard({ order, lotLabel, dragHandleProps }: OrderCardProps) {
  const badge = STATUS_BADGE[order.current_status];

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* Drag handle */}
      <div
        {...dragHandleProps}
        className="flex items-center justify-between px-3 pt-2.5 pb-1 cursor-grab active:cursor-grabbing"
        aria-label="Drag to reorder"
      >
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${badge.className}`}
        >
          {badge.label}
        </span>
        <svg
          className="h-4 w-4 text-slate-300"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
        </svg>
      </div>

      <Link href={`/orders/${order.id}`} className="block px-3 pb-3">
        <p className="text-sm font-semibold text-slate-900 truncate">
          {order.customer_name}
        </p>
        <p className="text-xs text-slate-500 mt-0.5 truncate">{lotLabel}</p>

        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
          {order.quantity_bags != null && (
            <span>{order.quantity_bags} bags</span>
          )}
          {order.quantity_bags != null && order.quantity_kg != null && (
            <span className="text-slate-300">·</span>
          )}
          {order.quantity_kg != null && (
            <span>{order.quantity_kg.toFixed(1)} kg</span>
          )}
        </div>

        <p className="mt-1 text-xs text-slate-400">Due: {order.due_date}</p>
      </Link>
    </div>
  );
}
