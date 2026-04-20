import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getRoastsForGhostOverlay } from "@/lib/tools/roasting";
import type { Profile } from "@/lib/types";

const ghostOptionsSchema = z.object({
  origin: z.string().min(1).max(100),
  excludeId: z.string().uuid().optional(),
});

export async function GET(req: NextRequest) {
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

  // 3. Parse and validate query params
  const rawParams = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = ghostOptionsSchema.safeParse(rawParams);

  if (!parsed.success) {
    return Response.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const { origin, excludeId } = parsed.data;

  // 4. Fetch ghost overlay options
  try {
    const roasts = await getRoastsForGhostOverlay(origin, roastery_id, excludeId);
    return Response.json(roasts);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
