import { createClient } from "@/lib/supabase/server";
import type {
  RoastRecord,
  CheckpointData,
  PaginatedResponse,
} from "@/lib/types";
import type { SubmitRoastRequest, ListRoastsQuery } from "@/lib/schemas";

// ---------------------------------------------------------------------------
// Friendly error mapper for Supabase / RPC failures
// ---------------------------------------------------------------------------

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.toLowerCase().includes("insufficient stock") ||
    msg.toLowerCase().includes("insufficient_stock")
  ) {
    return "Not enough stock in the selected lot.";
  }
  if (
    msg.toLowerCase().includes("lot not found") ||
    msg.toLowerCase().includes("lot_id")
  ) {
    return "Selected inventory lot not found.";
  }
  return "Something went wrong. Please try again.";
}

// ---------------------------------------------------------------------------
// submitRoast
// Calls the submit_roast_with_inventory RPC (atomic batch + deduct stock).
// Returns the new roast_record UUID.
// ---------------------------------------------------------------------------

export async function submitRoast(
  data: SubmitRoastRequest,
  roasterId: string,
  roasteryId: string
): Promise<string> {
  const supabase = await createClient();

  const { data: roastId, error } = await supabase.rpc(
    "submit_roast_with_inventory",
    {
      p_roastery_id: roasteryId,
      p_roaster_id: roasterId,
      p_lot_id: data.lot_id,
      p_date: data.date,
      p_coffee_origin: data.coffee_origin,
      p_processing_method: data.processing_method,
      p_green_weight_kg: data.green_weight_kg,
      p_roaster_used: data.roaster_used,
      p_charge_temp_c: data.charge_temp_c,
      p_turning_point_min: data.turning_point_min,
      p_first_crack_min: data.first_crack_min,
      p_drop_time_min: data.drop_time_min,
      p_drop_temp_c: data.drop_temp_c,
      p_final_bean_weight_kg: data.final_bean_weight_kg,
      p_notes: data.notes ?? null,
      p_flavor_notes: data.flavor_notes ?? null,
    }
  );

  if (error) {
    throw new Error(friendlyError(error));
  }

  if (typeof roastId !== "string" || roastId === "") {
    throw new Error("Something went wrong. Please try again.");
  }

  return roastId;
}

// ---------------------------------------------------------------------------
// getRoastById
// Returns the roast record joined with its checkpoint data.
// ---------------------------------------------------------------------------

export async function getRoastById(
  id: string,
  roasteryId: string
): Promise<RoastRecord & { checkpoint: CheckpointData | null }> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("roast_records")
    .select(
      `
      *,
      checkpoint:checkpoint_data(*)
    `
    )
    .eq("id", id)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .single();

  if (error) {
    throw new Error(friendlyError(error));
  }

  // Supabase returns the joined relation as an array when using select — normalise it.
  const raw = data as RoastRecord & {
    checkpoint: CheckpointData[] | CheckpointData | null;
  };

  const checkpoint = Array.isArray(raw.checkpoint)
    ? (raw.checkpoint[0] ?? null)
    : raw.checkpoint;

  return { ...raw, checkpoint };
}

// ---------------------------------------------------------------------------
// listRoasts
// Returns a paginated list of roast records with optional filters.
// ---------------------------------------------------------------------------

export async function listRoasts(
  filters: ListRoastsQuery,
  roasteryId: string
): Promise<PaginatedResponse<RoastRecord>> {
  const supabase = await createClient();

  const { page, per_page, date_from, date_to, coffee_origin, processing_method, roaster_used } =
    filters;

  const from = (page - 1) * per_page;
  const to = from + per_page - 1;

  let query = supabase
    .from("roast_records")
    .select("*", { count: "exact" })
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (date_from) query = query.gte("date", date_from);
  if (date_to) query = query.lte("date", date_to);
  if (coffee_origin) query = query.ilike("coffee_origin", `%${coffee_origin}%`);
  if (processing_method) query = query.ilike("processing_method", `%${processing_method}%`);
  if (roaster_used) query = query.ilike("roaster_used", `%${roaster_used}%`);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(friendlyError(error));
  }

  return {
    data: (data ?? []) as RoastRecord[],
    total: count ?? 0,
    page,
    per_page,
  };
}

// ---------------------------------------------------------------------------
// getRoastsForGhostOverlay
// Returns up to 20 past roasts with the same coffee_origin for the ghost
// curve selector. Optionally excludes the currently viewed roast.
// ---------------------------------------------------------------------------

export async function getRoastsForGhostOverlay(
  origin: string,
  roasteryId: string,
  excludeId?: string
): Promise<Pick<RoastRecord, "id" | "date" | "roaster_used">[]> {
  const supabase = await createClient();

  let query = supabase
    .from("roast_records")
    .select("id, date, roaster_used")
    .eq("roastery_id", roasteryId)
    .eq("coffee_origin", origin)
    .is("archived_at", null)
    .order("date", { ascending: false })
    .limit(20);

  if (excludeId) {
    query = query.neq("id", excludeId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(friendlyError(error));
  }

  return (data ?? []) as Pick<RoastRecord, "id" | "date" | "roaster_used">[];
}
