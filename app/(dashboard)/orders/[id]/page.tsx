import { notFound } from "next/navigation";
import Link from "next/link";
import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import OrderHistory from "@/app/components/orders/OrderHistory";
import type { Order, OrderStatus, OrderStatusEvent } from "@/lib/types";

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  in_production: "In Production",
  ready: "Ready",
  delivered: "Delivered",
};

const STATUS_BADGE_COLORS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  in_production: "bg-blue-100 text-blue-700",
  ready: "bg-green-100 text-green-700",
  delivered: "bg-slate-100 text-slate-600",
};

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  const [{ data: rawOrder }, { data: rawEvents }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        `id, roastery_id, customer_name, lot_id, quantity_bags, quantity_kg, due_date, current_status, notes, created_by, archived_at, created_at,
         inventory_lots(origin)`
      )
      .eq("id", id)
      .eq("roastery_id", roasteryId)
      .single(),

    supabase
      .from("order_status_events")
      .select(
        "id, order_id, roastery_id, from_status, to_status, changed_by, changed_at"
      )
      .eq("order_id", id)
      .eq("roastery_id", roasteryId)
      .order("changed_at", { ascending: true }),
  ]);

  if (!rawOrder) notFound();

  const order: Order = {
    id: rawOrder.id,
    roastery_id: rawOrder.roastery_id as string,
    customer_name: rawOrder.customer_name as string,
    lot_id: rawOrder.lot_id as string,
    quantity_bags: rawOrder.quantity_bags as number | null,
    quantity_kg: rawOrder.quantity_kg as number | null,
    due_date: rawOrder.due_date as string,
    current_status: rawOrder.current_status as OrderStatus,
    notes: rawOrder.notes as string | null,
    created_by: rawOrder.created_by as string,
    archived_at: rawOrder.archived_at as string | null,
    created_at: rawOrder.created_at as string,
  };

  const lotRaw = rawOrder.inventory_lots as unknown;
  const lotLabel =
    (Array.isArray(lotRaw) ? (lotRaw[0] as { origin: string } | undefined) : (lotRaw as { origin: string } | null))
      ?.origin ?? "Unknown";

  const events: OrderStatusEvent[] = (rawEvents ?? []) as OrderStatusEvent[];

  const FIELD_CLASS = "text-sm font-medium text-slate-700";
  const VALUE_CLASS = "text-sm text-slate-900 mt-0.5";

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            {order.customer_name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{lotLabel} · Due {order.due_date}</p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_COLORS[order.current_status]}`}
          >
            {STATUS_LABELS[order.current_status]}
          </span>
          <Link href="/orders" className="text-sm text-slate-500 hover:text-slate-700">
            &larr; All orders
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Details</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          <div>
            <p className={FIELD_CLASS}>Customer</p>
            <p className={VALUE_CLASS}>{order.customer_name}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Coffee</p>
            <p className={VALUE_CLASS}>{lotLabel}</p>
          </div>
          {order.quantity_bags != null && (
            <div>
              <p className={FIELD_CLASS}>Quantity (bags)</p>
              <p className={VALUE_CLASS}>{order.quantity_bags}</p>
            </div>
          )}
          {order.quantity_kg != null && (
            <div>
              <p className={FIELD_CLASS}>Quantity (kg)</p>
              <p className={VALUE_CLASS}>{order.quantity_kg.toFixed(1)}</p>
            </div>
          )}
          <div>
            <p className={FIELD_CLASS}>Due Date</p>
            <p className={VALUE_CLASS}>{order.due_date}</p>
          </div>
          <div>
            <p className={FIELD_CLASS}>Status</p>
            <p className={VALUE_CLASS}>{STATUS_LABELS[order.current_status]}</p>
          </div>
          {order.notes && (
            <div className="col-span-2">
              <p className={FIELD_CLASS}>Notes</p>
              <p className={`${VALUE_CLASS} whitespace-pre-wrap`}>{order.notes}</p>
            </div>
          )}
        </div>
      </div>

      <OrderHistory events={events} />
    </div>
  );
}
