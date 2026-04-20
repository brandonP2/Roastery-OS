import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deactivateUserSchema } from "@/lib/schemas";

/**
 * POST /api/auth/deactivate
 *
 * Admin-only. Bans the target user (100-year ban = effectively permanent)
 * and sets profiles.deactivated_at = now().
 *
 * To reactivate, an admin must call Supabase's updateUserById with
 * ban_duration: 'none' and clear profiles.deactivated_at via a separate route.
 */
export async function POST(req: NextRequest) {
  // 1. Parse body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // 2. Validate input
  const parsed = deactivateUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 3. Auth check — only admins may deactivate
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: adminProfile } = await supabase
    .from("profiles")
    .select("role, roastery_id")
    .eq("id", user.id)
    .single();

  if (!adminProfile || adminProfile.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user_id } = parsed.data;

  // Guard: cannot deactivate yourself
  if (user_id === user.id) {
    return Response.json(
      { error: "You cannot deactivate your own account." },
      { status: 400 }
    );
  }

  // Guard: target must belong to the same roastery (RLS defence-in-depth)
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("roastery_id")
    .eq("id", user_id)
    .single();

  if (
    !targetProfile ||
    targetProfile.roastery_id !== adminProfile.roastery_id
  ) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  // 4. Ban the user via service role (100 years = effectively permanent)
  const adminClient = createAdminClient();
  const { error: banError } = await adminClient.auth.admin.updateUserById(
    user_id,
    { ban_duration: "876600h" } // 100 years
  );

  if (banError) {
    return Response.json(
      { error: "Could not deactivate user. Please try again." },
      { status: 500 }
    );
  }

  // 5. Stamp profiles.deactivated_at
  // Use admin client to bypass RLS (profile belongs to another user)
  const { error: profileError } = await adminClient
    .from("profiles")
    .update({ deactivated_at: new Date().toISOString() })
    .eq("id", user_id);

  if (profileError) {
    // Ban succeeded but profile stamp failed — log internally, surface generic error
    return Response.json(
      { error: "User was banned but profile update failed. Contact support." },
      { status: 500 }
    );
  }

  return Response.json({ success: true }, { status: 200 });
}
