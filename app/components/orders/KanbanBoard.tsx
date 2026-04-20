"use client";

import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import OrderCard from "@/app/components/orders/OrderCard";
import type { Order, OrderStatus } from "@/lib/types";

interface KanbanBoardProps {
  orders: Order[];
  lotLabels: Record<string, string>;
  onStatusChange: (orderId: string, newStatus: OrderStatus) => Promise<void>;
}

const COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "in_production", label: "In Production" },
  { status: "ready", label: "Ready" },
  { status: "delivered", label: "Delivered" },
];

const ORDER_STATUSES: OrderStatus[] = ["pending", "in_production", "ready", "delivered"];
function isOrderStatus(val: unknown): val is OrderStatus {
  return ORDER_STATUSES.includes(val as OrderStatus);
}

const COLUMN_COLORS: Record<OrderStatus, string> = {
  pending: "border-t-yellow-400",
  in_production: "border-t-blue-400",
  ready: "border-t-green-400",
  delivered: "border-t-slate-300",
};

interface SortableCardProps {
  order: Order;
  lotLabel: string;
}

function SortableCard({ order, lotLabel }: SortableCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: order.id, data: { status: order.current_status } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <OrderCard
        order={order}
        lotLabel={lotLabel}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export default function KanbanBoard({
  orders: initialOrders,
  lotLabels,
  onStatusChange,
}: KanbanBoardProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const activeOrder = activeId ? orders.find((o) => o.id === activeId) ?? null : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);

    const { active, over } = event;
    if (!over) return;

    const orderId = String(active.id);
    const overData = over.data.current as { status?: OrderStatus } | undefined;
    const rawId = String(over.id);
    const targetStatus = overData?.status ?? (isOrderStatus(rawId) ? rawId : null);
    if (!targetStatus) return; // dropped on a card, not a column — ignore

    const order = orders.find((o) => o.id === orderId);
    if (!order || order.current_status === targetStatus) return;

    // Optimistic update
    const previousOrders = orders;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, current_status: targetStatus } : o
      )
    );

    try {
      await onStatusChange(orderId, targetStatus);
    } catch {
      // Revert on error
      setOrders(previousOrders);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-4 gap-4 min-h-[600px]">
        {COLUMNS.map(({ status, label }) => {
          const columnOrders = orders.filter(
            (o) => o.current_status === status
          );
          return (
            <KanbanColumn
              key={status}
              status={status}
              label={label}
              colorClass={COLUMN_COLORS[status]}
              orders={columnOrders}
              lotLabels={lotLabels}
            />
          );
        })}
      </div>

      <DragOverlay>
        {activeOrder && (
          <div className="rotate-1 shadow-xl">
            <OrderCard
              order={activeOrder}
              lotLabel={lotLabels[activeOrder.lot_id] ?? "Unknown"}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

interface KanbanColumnProps {
  status: OrderStatus;
  label: string;
  colorClass: string;
  orders: Order[];
  lotLabels: Record<string, string>;
}

function KanbanColumn({
  status,
  label,
  colorClass,
  orders,
  lotLabels,
}: KanbanColumnProps) {
  const { setNodeRef } = useSortable({
    id: status,
    data: { status },
    disabled: true,
  });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl border border-stone-200 bg-stone-50 border-t-4 ${colorClass} flex flex-col min-h-[200px]`}
    >
      <div className="px-3 py-3 flex items-center justify-between border-b border-stone-200">
        <h3 className="text-sm font-semibold text-stone-700">{label}</h3>
        <span className="text-xs font-medium text-stone-500 bg-white rounded-full px-2 py-0.5 border border-stone-200">
          {orders.length}
        </span>
      </div>

      <SortableContext
        items={orders.map((o) => o.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1 px-2 py-2 space-y-2 overflow-y-auto">
          {orders.length === 0 ? (
            <p className="text-xs text-stone-400 text-center py-6">No orders</p>
          ) : (
            orders.map((order) => (
              <SortableCard
                key={order.id}
                order={order}
                lotLabel={lotLabels[order.lot_id] ?? "Unknown"}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}
