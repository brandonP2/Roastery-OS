import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getRoastById } from "@/lib/tools/roasting";
import type { Profile } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Auth check
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Fetch profile for roastery_id
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("roastery_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return Response.json({ error: "Profile not found" }, { status: 401 });
  }

  const { roastery_id } = profile as Pick<Profile, "roastery_id">;

  // 3. Resolve route param
  const { id } = await params;

  // 4. Fetch roast record with checkpoint data
  try {
    const roast = await getRoastById(id, roastery_id);
    return Response.json(roast);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    // Distinguish "not found" from genuine server errors
    if (message.includes("not found") || message.toLowerCase().includes("no rows")) {
      return Response.json({ error: "Roast record not found" }, { status: 404 });
    }
    return Response.json({ error: message }, { status: 500 });
  }
}
