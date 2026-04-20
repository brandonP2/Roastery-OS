import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOrderById, getOrderHistory } from "@/lib/tools/orders";

// ---------------------------------------------------------------------------
// GET /api/orders/[id]
// Any authenticated user. Returns the order + its status history.
// ---------------------------------------------------------------------------

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 1. Auth
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("roastery_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roastery_id = profile.roastery_id as string;

  // 2. Fetch order + history
  try {
    const [order, history] = await Promise.all([
      getOrderById(id, roastery_id),
      getOrderHistory(id, roastery_id),
    ]);

    if (!order) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }

    return Response.json({ order, history }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
