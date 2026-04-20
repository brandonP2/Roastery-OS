import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateOrderStatusSchema } from "@/lib/schemas";
import { updateOrderStatus } from "@/lib/tools/orders";
import type { Profile } from "@/lib/types";

// ---------------------------------------------------------------------------
// PATCH /api/orders/[id]/status
// Sales Person + Admin only. Moves an order to a new Kanban status.
// ---------------------------------------------------------------------------

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 1. Parse body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 2. Validate
  const parsed = updateOrderStatusSchema.safeParse(body);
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

  // 5. Update status
  try {
    await updateOrderStatus(id, parsed.data.status, user.id, roastery_id);
    return Response.json({ ok: true }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
