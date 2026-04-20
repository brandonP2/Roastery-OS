"use client";

import KanbanBoard from "@/app/components/orders/KanbanBoard";
import type { Order, OrderStatus } from "@/lib/types";

interface KanbanBoardClientProps {
  orders: Order[];
  lotLabels: Record<string, string>;
}

export default function KanbanBoardClient({
  orders,
  lotLabels,
}: KanbanBoardClientProps) {
  async function handleStatusChange(
    orderId: string,
    newStatus: OrderStatus
  ): Promise<void> {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });

    if (!res.ok) {
      const body: unknown = await res.json().catch(() => ({}));
      const message =
        body !== null &&
        typeof body === "object" &&
        "error" in body &&
        typeof (body as { error: unknown }).error === "string"
          ? (body as { error: string }).error
          : "Failed to update order status.";
      throw new Error(message);
    }
  }

  return (
    <KanbanBoard
      orders={orders}
      lotLabels={lotLabels}
      onStatusChange={handleStatusChange}
    />
  );
}
