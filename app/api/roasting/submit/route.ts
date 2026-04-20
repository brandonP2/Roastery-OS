import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { submitRoastSchema } from "@/lib/schemas";
import { submitRoast } from "@/lib/tools/roasting";
import type { Profile } from "@/lib/types";

export async function POST(req: NextRequest) {
  // 1. Parse body — catch malformed JSON early
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 2. Auth: get the current session user
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 3. Fetch profile to resolve roastery_id (never trust client-supplied value)
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("roastery_id, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return Response.json({ error: "Profile not found" }, { status: 401 });
  }

  const { roastery_id } = profile as Pick<Profile, "roastery_id" | "role">;

  // 4. Validate request body with Zod
  const parsed = submitRoastSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 5. Sanitize text fields at the LLM injection boundary
  const sanitized = {
    ...parsed.data,
    coffee_origin: parsed.data.coffee_origin.replace(/[\r\n]/g, " "),
    processing_method: parsed.data.processing_method.replace(/[\r\n]/g, " "),
    roaster_used: parsed.data.roaster_used.replace(/[\r\n]/g, " "),
    notes: parsed.data.notes?.replace(/[\r\n]/g, " "),
    flavor_notes: parsed.data.flavor_notes?.replace(/[\r\n]/g, " "),
  };

  // 6. Call the tool — errors are already user-friendly
  try {
    const roastId = await submitRoast(sanitized, user.id, roastery_id);
    return Response.json({ id: roastId }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
