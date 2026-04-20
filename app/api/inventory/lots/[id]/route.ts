import { getRequiredProfile } from "@/lib/auth";
import { getLotById } from "@/lib/tools/inventory";

// ---------------------------------------------------------------------------
// GET /api/inventory/lots/[id]
// Returns a single inventory lot by ID.
// All roles may read.
// ---------------------------------------------------------------------------

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Auth
  let profile: Awaited<ReturnType<typeof getRequiredProfile>>;
  try {
    profile = await getRequiredProfile();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // 2. Fetch lot
  try {
    const lot = await getLotById(id, profile.roasteryId);
    if (!lot) {
      return Response.json({ error: "Lot not found." }, { status: 404 });
    }
    return Response.json(lot);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
