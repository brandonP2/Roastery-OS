import { NextRequest } from "next/server";
import { getRequiredProfile } from "@/lib/auth";
import { adjustStockSchema } from "@/lib/schemas";
import { adjustStock } from "@/lib/tools/inventory";

// ---------------------------------------------------------------------------
// POST /api/inventory/lots/[id]/adjust
// Applies a stock delta (positive or negative) to the lot.
// Warehouse Manager and Admin only.
// ---------------------------------------------------------------------------

export async function POST(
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
  const parsed = adjustStockSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 5. Sanitize reason at injection boundary
  const reason = parsed.data.reason.replace(/[\r\n]/g, " ");

  const { id } = await params;

  // 6. Apply adjustment
  try {
    await adjustStock(id, parsed.data.delta_kg, reason, profile.roasteryId, profile.userId);
    return Response.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong. Please try again.";
    const status = message === "Lot not found." ? 404 : 400;
    return Response.json({ error: message }, { status });
  }
}
