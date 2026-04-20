import { NextRequest } from "next/server";
import { getRequiredProfile } from "@/lib/auth";
import { addLotSchema } from "@/lib/schemas";
import { listLots, addLot } from "@/lib/tools/inventory";

// ---------------------------------------------------------------------------
// GET /api/inventory/lots
// Returns all active inventory lots for the authenticated user's roastery.
// All roles may read.
// ---------------------------------------------------------------------------

export async function GET() {
  let profile: Awaited<ReturnType<typeof getRequiredProfile>>;
  try {
    profile = await getRequiredProfile();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const lots = await listLots(profile.roasteryId);
    return Response.json(lots);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// POST /api/inventory/lots
// Creates a new inventory lot + initial stock movement.
// Warehouse Manager and Admin only.
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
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

  // 4. Validate with Zod
  const parsed = addLotSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 5. Sanitize text fields at injection boundary
  const sanitized = {
    ...parsed.data,
    origin: parsed.data.origin.replace(/[\r\n]/g, " "),
    farm_producer: parsed.data.farm_producer?.replace(/[\r\n]/g, " "),
    processing_method: parsed.data.processing_method.replace(/[\r\n]/g, " "),
  };

  // 6. Create lot
  try {
    const lot = await addLot(sanitized, profile.roasteryId, profile.userId);
    return Response.json(lot, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
