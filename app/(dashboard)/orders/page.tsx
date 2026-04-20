import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import KanbanBoardClient from "@/app/components/orders/KanbanBoardClient";
import type { Order, InventoryLot } from "@/lib/types";

export default async function OrdersPage() {
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  const [{ data: rawOrders }, { data: rawLots }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, roastery_id, customer_name, lot_id, quantity_bags, quantity_kg, due_date, current_status, notes, created_by, archived_at, created_at"
      )
      .eq("roastery_id", roasteryId)
      .is("archived_at", null)
      .order("created_at", { ascending: false }),

    supabase
      .from("inventory_lots")
      .select("id, origin")
      .eq("roastery_id", roasteryId)
      .is("archived_at", null),
  ]);

  const orders: Order[] = (rawOrders ?? []) as Order[];

  const lotLabels: Record<string, string> = {};
  for (const lot of (rawLots ?? []) as Pick<InventoryLot, "id" | "origin">[]) {
    lotLabels[lot.id] = lot.origin;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Orders</h1>
      </div>
      <KanbanBoardClient orders={orders} lotLabels={lotLabels} />
    </div>
  );
}
