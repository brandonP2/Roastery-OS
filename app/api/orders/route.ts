import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createOrderSchema } from "@/lib/schemas";
import { createOrder, listOrders } from "@/lib/tools/orders";
import type { Profile } from "@/lib/types";

// ---------------------------------------------------------------------------
// POST /api/orders
// Sales Person + Admin only. Creates a new order.
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  // 1. Parse body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 2. Validate
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 3. Auth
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
    .select("roastery_id, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roastery_id, role } = profile as Pick<Profile, "roastery_id" | "role">;

  // 4. Role check — sales_person + admin only
  if (role !== "sales_person" && role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // 5. Sanitize text fields
  const sanitized = {
    ...parsed.data,
    customer_name: parsed.data.customer_name.replace(/[\r\n]/g, " "),
    notes: parsed.data.notes?.replace(/[\r\n]/g, " "),
  };

  // 6. Create order
  try {
    const id = await createOrder(sanitized, user.id, roastery_id);
    return Response.json({ id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// GET /api/orders
// Any authenticated user. Returns all non-archived orders.
// ---------------------------------------------------------------------------

export async function GET(_req: NextRequest) {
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

  // 2. List orders
  try {
    const orders = await listOrders(roastery_id);
    return Response.json(orders, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
