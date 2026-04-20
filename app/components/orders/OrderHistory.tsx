import type { OrderStatusEvent, OrderStatus } from "@/lib/types";

interface OrderHistoryProps {
  events: OrderStatusEvent[];
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  in_production: "In Production",
  ready: "Ready",
  delivered: "Delivered",
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  in_production: "bg-blue-100 text-blue-700",
  ready: "bg-green-100 text-green-700",
  delivered: "bg-stone-100 text-stone-600",
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrderHistory({ events }: OrderHistoryProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-stone-900 mb-4">History</h2>
        <p className="text-sm text-stone-500">No status changes recorded yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-stone-900 mb-4">History</h2>
      <ol className="relative border-l border-stone-200 space-y-6 ml-3">
        {events.map((event) => (
          <li key={event.id} className="ml-4">
            {/* Dot */}
            <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-stone-300" />

            <div className="flex flex-wrap items-center gap-2">
              {event.from_status && (
                <>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[event.from_status]}`}
                  >
                    {STATUS_LABELS[event.from_status]}
                  </span>
                  <svg
                    className="h-3 w-3 text-stone-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                  </svg>
                </>
              )}
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[event.to_status]}`}
              >
                {STATUS_LABELS[event.to_status]}
              </span>
            </div>

            <p className="mt-1 text-xs text-stone-400 tabular-nums">
              {formatDateTime(event.changed_at)}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
