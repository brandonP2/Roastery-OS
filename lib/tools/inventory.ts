import { createClient } from "@/lib/supabase/server";
import type { InventoryLot, StockMovement } from "@/lib/types";
import type { AddLotRequest } from "@/lib/schemas";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LotWithLb = InventoryLot & { current_weight_lb: number };

// ---------------------------------------------------------------------------
// Friendly error mapper
// ---------------------------------------------------------------------------

function friendlyError(err: unknown): string {
  let msg: string;
  if (err instanceof Error) {
    msg = err.message;
  } else if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as Record<string, unknown>).message === "string"
  ) {
    msg = (err as Record<string, unknown>).message as string;
  } else {
    msg = String(err);
  }

  if (
    msg.toLowerCase().includes("resulting stock below zero") ||
    msg.toLowerCase().includes("adjustment would bring stock below zero")
  ) {
    return "Adjustment would bring stock below zero.";
  }
  if (msg === "Lot not found.") {
    return "Lot not found.";
  }
  return "Something went wrong. Please try again.";
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function appendLb(lot: InventoryLot): LotWithLb {
  return {
    ...lot,
    current_weight_lb: Math.round(lot.current_weight_kg * 2.20462 * 100) / 100,
  };
}

// ---------------------------------------------------------------------------
// listLots
// ---------------------------------------------------------------------------

export async function listLots(roasteryId: string): Promise<LotWithLb[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("inventory_lots")
    .select("*")
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("origin", { ascending: true });

  if (error) {
    throw new Error(friendlyError(error));
  }

  return (data ?? []).map((lot) => appendLb(lot as InventoryLot));
}

// ---------------------------------------------------------------------------
// getLotById
// ---------------------------------------------------------------------------

export async function getLotById(
  id: string,
  roasteryId: string
): Promise<LotWithLb | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("inventory_lots")
    .select("*")
    .eq("id", id)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .single();

  if (error) {
    // PGRST116 = no rows found — not a hard error
    if (error.code === "PGRST116") return null;
    throw new Error(friendlyError(error));
  }

  if (!data) return null;

  return appendLb(data as InventoryLot);
}

// ---------------------------------------------------------------------------
// addLot
// ---------------------------------------------------------------------------

export async function addLot(
  data: AddLotRequest,
  roasteryId: string,
  callerId: string
): Promise<InventoryLot> {
  const supabase = await createClient();

  const initial_total_weight_kg = data.bag_count * data.weight_per_bag_kg;

  const { data: inserted, error } = await supabase
    .from("inventory_lots")
    .insert({
      roastery_id: roasteryId,
      origin: data.origin,
      farm_producer: data.farm_producer ?? null,
      processing_method: data.processing_method,
      purchase_date: data.purchase_date,
      bag_count: data.bag_count,
      weight_per_bag_kg: data.weight_per_bag_kg,
      initial_total_weight_kg,
      current_weight_kg: initial_total_weight_kg,
      low_stock_threshold_kg: data.low_stock_threshold_kg,
    })
    .select()
    .single();

  if (error) {
    throw new Error(friendlyError(error));
  }

  const lot = inserted as InventoryLot;

  // Insert initial stock movement
  const { error: movError } = await supabase.from("stock_movements").insert({
    lot_id: lot.id,
    roastery_id: roasteryId,
    delta_kg: initial_total_weight_kg,
    reason: "Initial stock",
    source: "initial",
    roast_record_id: null,
    created_by: callerId,
  });

  if (movError) {
    throw new Error(friendlyError(movError));
  }

  return lot;
}

// ---------------------------------------------------------------------------
// adjustStock
// ---------------------------------------------------------------------------

export async function adjustStock(
  lotId: string,
  deltaKg: number,
  reason: string,
  roasteryId: string,
  callerId: string
): Promise<void> {
  const supabase = await createClient();

  // Fetch current weight first to validate the adjustment won't go negative
  const { data: current, error: fetchError } = await supabase
    .from("inventory_lots")
    .select("current_weight_kg")
    .eq("id", lotId)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .single();

  if (fetchError) {
    if (fetchError.code === "PGRST116") {
      throw new Error("Lot not found.");
    }
    throw new Error(friendlyError(fetchError));
  }

  if (!current) {
    throw new Error("Lot not found.");
  }

  const resultingWeight =
    (current as { current_weight_kg: number }).current_weight_kg + deltaKg;

  if (resultingWeight < 0) {
    throw new Error("resulting stock below zero");
  }

  // Perform the UPDATE
  const { error: updateError } = await supabase
    .from("inventory_lots")
    .update({ current_weight_kg: resultingWeight })
    .eq("id", lotId)
    .eq("roastery_id", roasteryId);

  if (updateError) {
    throw new Error(friendlyError(updateError));
  }

  // Insert movement record
  const { error: movError } = await supabase.from("stock_movements").insert({
    lot_id: lotId,
    roastery_id: roasteryId,
    delta_kg: deltaKg,
    reason,
    source: "manual",
    roast_record_id: null,
    created_by: callerId,
  });

  if (movError) {
    throw new Error(friendlyError(movError));
  }
}

// ---------------------------------------------------------------------------
// getLotHistory
// ---------------------------------------------------------------------------

export async function getLotHistory(
  lotId: string,
  roasteryId: string
): Promise<StockMovement[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("stock_movements")
    .select("*")
    .eq("lot_id", lotId)
    .eq("roastery_id", roasteryId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(friendlyError(error));
  }

  return (data ?? []) as StockMovement[];
}

// ---------------------------------------------------------------------------
// setLowStockThreshold
// ---------------------------------------------------------------------------

export async function setLowStockThreshold(
  lotId: string,
  thresholdKg: number,
  roasteryId: string
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("inventory_lots")
    .update({ low_stock_threshold_kg: thresholdKg })
    .eq("id", lotId)
    .eq("roastery_id", roasteryId);

  if (error) {
    throw new Error(friendlyError(error));
  }
}
