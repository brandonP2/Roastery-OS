import { getRequiredProfile } from "@/lib/auth";
import { getLotHistory } from "@/lib/tools/inventory";

// ---------------------------------------------------------------------------
// GET /api/inventory/lots/[id]/history
// Returns all stock movements for a given lot, newest first.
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

  // 2. Fetch history
  try {
    const movements = await getLotHistory(id, profile.roasteryId);
    return Response.json(movements);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
