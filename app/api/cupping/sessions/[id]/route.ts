import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionById } from "@/lib/tools/cupping";

// ---------------------------------------------------------------------------
// GET /api/cupping/sessions/[id]
// Any authenticated user. Returns session + scores + linked roast summary.
// ---------------------------------------------------------------------------

export async function GET(
  req: NextRequest,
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

  // 2. Fetch session
  try {
    const session = await getSessionById(id, roastery_id);
    if (!session) {
      return Response.json({ error: "Session not found" }, { status: 404 });
    }

    // Also fetch the linked roast summary for context
    const { data: roast } = await supabase
      .from("roast_records")
      .select("id, date, coffee_origin, processing_method, roaster_used")
      .eq("id", session.roast_record_id)
      .eq("roastery_id", roastery_id)
      .single();

    return Response.json({ session, roast_summary: roast ?? null }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
