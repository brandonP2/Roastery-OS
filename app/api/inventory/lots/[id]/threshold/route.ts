import { NextRequest } from "next/server";
import { getRequiredProfile } from "@/lib/auth";
import { setThresholdSchema } from "@/lib/schemas";
import { setLowStockThreshold } from "@/lib/tools/inventory";

// ---------------------------------------------------------------------------
// PATCH /api/inventory/lots/[id]/threshold
// Updates the low-stock alert threshold for a lot.
// Warehouse Manager and Admin only.
// ---------------------------------------------------------------------------

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Auth
  let profile: Awaited<ReturnType<typeof getRequiredProfile>>;
  try {
    profile = await getRequiredProfile();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Role check
  if (!["warehouse_manager", "admin"].includes(profile.role)) {
    return Response.json({ error: "Not authorized." }, { status: 403 });
  }

  // 3. Parse body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 4. Validate
  const parsed = setThresholdSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const { id } = await params;

  // 5. Apply threshold update
  try {
    await setLowStockThreshold(id, parsed.data.low_stock_threshold_kg, profile.roasteryId);
    return Response.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
