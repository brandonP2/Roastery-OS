import { createClient } from "@/lib/supabase/server";
import type {
  Order,
  OrderStatus,
  OrderStatusEvent,
  Notification,
  UserRole,
} from "@/lib/types";
import type { CreateOrderRequest } from "@/lib/schemas";

// ---------------------------------------------------------------------------
// Friendly error mapper
// ---------------------------------------------------------------------------

export function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.toLowerCase().includes("foreign key") || msg.toLowerCase().includes("lot_id")) {
    return "The selected inventory lot was not found.";
  }
  if (msg.toLowerCase().includes("not found")) {
    return "Record not found.";
  }
  return "Something went wrong. Please try again.";
}

// ---------------------------------------------------------------------------
// createOrder
// Inserts a new order with current_status = 'pending'. Returns the new id.
// ---------------------------------------------------------------------------

export async function createOrder(
  data: CreateOrderRequest,
  createdBy: string,
  roasteryId: string
): Promise<string> {
  const supabase = await createClient();

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      roastery_id: roasteryId,
      customer_name: data.customer_name,
      lot_id: data.lot_id,
      quantity_bags: data.quantity_bags ?? null,
      quantity_kg: data.quantity_kg ?? null,
      due_date: data.due_date,
      current_status: "pending" as OrderStatus,
      notes: data.notes ?? null,
      created_by: createdBy,
    })
    .select("id")
    .single();

  if (error || !order) {
    throw new Error(friendlyError(error ?? new Error("Insert returned no data")));
  }

  return order.id as string;
}

// ---------------------------------------------------------------------------
// listOrders
// Returns all non-archived orders for the roastery.
// ---------------------------------------------------------------------------

export async function listOrders(roasteryId: string): Promise<Order[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw new Error(friendlyError(error));

  return (data ?? []) as Order[];
}

// ---------------------------------------------------------------------------
// getOrderById
// Returns a single order or null if not found.
// ---------------------------------------------------------------------------

export async function getOrderById(
  id: string,
  roasteryId: string
): Promise<Order | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(friendlyError(error));
  }

  return data as Order | null;
}

// ---------------------------------------------------------------------------
// updateOrderStatus
// Updates orders.current_status and inserts a status event in the audit log.
// ---------------------------------------------------------------------------

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  changedBy: string,
  roasteryId: string
): Promise<void> {
  const supabase = await createClient();

  // 1. Fetch current status
  const { data: existing, error: fetchError } = await supabase
    .from("orders")
    .select("current_status")
    .eq("id", orderId)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .single();

  if (fetchError || !existing) {
    throw new Error("Order not found.");
  }

  const fromStatus = existing.current_status as OrderStatus;

  // 2. Update status
  const { error: updateError } = await supabase
    .from("orders")
    .update({ current_status: newStatus })
    .eq("id", orderId)
    .eq("roastery_id", roasteryId);

  if (updateError) throw new Error(friendlyError(updateError));

  // 3. Insert audit event
  const { error: eventError } = await supabase
    .from("order_status_events")
    .insert({
      order_id: orderId,
      roastery_id: roasteryId,
      from_status: fromStatus,
      to_status: newStatus,
      changed_by: changedBy,
    });

  if (eventError) throw new Error(friendlyError(eventError));
}

// ---------------------------------------------------------------------------
// getOrderHistory
// Returns the full status event log for an order.
// ---------------------------------------------------------------------------

export async function getOrderHistory(
  orderId: string,
  roasteryId: string
): Promise<OrderStatusEvent[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("order_status_events")
    .select("*")
    .eq("order_id", orderId)
    .eq("roastery_id", roasteryId)
    .order("changed_at", { ascending: true });

  if (error) throw new Error(friendlyError(error));

  return (data ?? []) as OrderStatusEvent[];
}

// ---------------------------------------------------------------------------
// getUnreadNotifications
// Returns all unread notifications for the calling user's role.
// Notifications are broadcast to all users sharing a role (e.g. all Head
// Roasters in the roastery) rather than to a specific user — per PRD FR-18.
// The _userId param is reserved for future per-user filtering.
// ---------------------------------------------------------------------------

export async function getUnreadNotifications(
  _userId: string,
  userRole: UserRole,
  roasteryId: string
): Promise<Notification[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("roastery_id", roasteryId)
    .eq("recipient_role", userRole)
    .is("read_at", null)
    .order("created_at", { ascending: false });

  if (error) throw new Error(friendlyError(error));

  return (data ?? []) as Notification[];
}

// ---------------------------------------------------------------------------
// markNotificationRead
// Sets read_at to now() for a notification.
// Scoped by roastery_id and recipient_role to prevent cross-tenant/cross-role
// writes regardless of RLS configuration.
// ---------------------------------------------------------------------------

export async function markNotificationRead(
  notificationId: string,
  _userId: string,
  roasteryId: string,
  userRole: UserRole
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("roastery_id", roasteryId)
    .eq("recipient_role", userRole);

  if (error) throw new Error(friendlyError(error));
}
