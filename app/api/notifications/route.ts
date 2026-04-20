import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUnreadNotifications } from "@/lib/tools/orders";
import { isUserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// GET /api/notifications
// Any authenticated user. Returns unread notifications for their role.
// ---------------------------------------------------------------------------

export async function GET(_req: NextRequest) {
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
    .select("roastery_id, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roastery_id = profile.roastery_id as string;
  const role = profile.role as string;

  if (!isUserRole(role)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Fetch unread notifications
  try {
    const notifications = await getUnreadNotifications(user.id, role, roastery_id);
    return Response.json(notifications, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
