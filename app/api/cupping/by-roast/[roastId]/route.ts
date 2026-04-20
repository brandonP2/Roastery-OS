import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionsByRoastId } from "@/lib/tools/cupping";

// ---------------------------------------------------------------------------
// GET /api/cupping/by-roast/[roastId]
// Any authenticated user. Returns all cupping sessions for a roast record.
// ---------------------------------------------------------------------------

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ roastId: string }> }
) {
  const { roastId } = await params;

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

  // 2. Fetch sessions
  try {
    const sessions = await getSessionsByRoastId(roastId, roastery_id);
    return Response.json(sessions, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
