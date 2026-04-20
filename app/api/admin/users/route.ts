import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";

// ---------------------------------------------------------------------------
// GET /api/admin/users
// Admin only. Returns all profiles in the roastery joined with role + status.
// Uses the service-role client to call auth.admin.listUsers().
// ---------------------------------------------------------------------------

export async function GET(_req: NextRequest) {
  // 1. Auth + admin check
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: callerProfile, error: profileError } = await supabase
    .from("profiles")
    .select("roastery_id, role")
    .eq("id", user.id)
    .single();

  if (profileError || !callerProfile) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (callerProfile.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const roastery_id = callerProfile.roastery_id as string;

  // 2. Fetch all profiles in this roastery via regular client (RLS ensures scope)
  const { data: profiles, error: listError } = await supabase
    .from("profiles")
    .select("id, roastery_id, email, full_name, role, deactivated_at, created_at")
    .eq("roastery_id", roastery_id)
    .order("created_at", { ascending: true });

  if (listError) {
    return Response.json({ error: "Could not retrieve users." }, { status: 500 });
  }

  // 3. Use admin client to get auth metadata (last sign in, etc.) and merge
  const adminClient = createAdminClient();
  const { data: authList, error: authListError } = await adminClient.auth.admin.listUsers();

  if (authListError) {
    // Non-fatal: return profiles without auth metadata
    return Response.json(profiles as Profile[], { status: 200 });
  }

  // Build a lookup by user id for quick join
  const authMap = new Map(authList.users.map((u) => [u.id, u]));

  const enriched = (profiles ?? []).map((p) => {
    const authUser = authMap.get(p.id as string);
    return {
      ...(p as Profile),
      last_sign_in_at: authUser?.last_sign_in_at ?? null,
      confirmed_at: authUser?.confirmed_at ?? null,
    };
  });

  return Response.json(enriched, { status: 200 });
}
