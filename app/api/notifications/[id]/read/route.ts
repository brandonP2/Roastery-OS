import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { markNotificationRead } from "@/lib/tools/orders";
import { isUserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// PATCH /api/notifications/[id]/read
// Any authenticated user. Marks a notification as read.
// Scoped by roastery_id + recipient_role at the query level — defence-in-depth
// on top of RLS.
// ---------------------------------------------------------------------------

export async function PATCH(
  _req: NextRequest,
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

  // 2. Mark as read — scoped to caller's roastery + role
  try {
    await markNotificationRead(id, user.id, roastery_id, role);
    return Response.json({ ok: true }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
