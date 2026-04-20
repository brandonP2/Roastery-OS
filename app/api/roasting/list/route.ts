import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listRoastsSchema } from "@/lib/schemas";
import { listRoasts } from "@/lib/tools/roasting";
import type { Profile } from "@/lib/types";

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

  // 3. Parse + validate query params with Zod
  const rawParams = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = listRoastsSchema.safeParse(rawParams);

  if (!parsed.success) {
    return Response.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  // 4. Call the tool
  try {
    const result = await listRoasts(parsed.data, roastery_id);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
