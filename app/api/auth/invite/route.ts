import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { inviteUserSchema } from "@/lib/schemas";

/**
 * POST /api/auth/invite
 *
 * Admin-only. Sends a Supabase invite email to the target address.
 * The role and roastery_id are embedded in raw_user_meta_data so the
 * profiles trigger (0003_triggers.sql) can auto-create the profile row
 * when the invite is accepted.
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
  const parsed = inviteUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 3. Auth check — only admins may invite
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, roastery_id")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  if (typeof profile.roastery_id !== "string" || !profile.roastery_id) {
    return Response.json(
      { error: "Admin account is missing a roastery. Contact support." },
      { status: 500 }
    );
  }

  // 4. Send invite via service-role client
  const { email, role } = parsed.data;
  // Sanitize user-supplied strings at injection point
  const safeEmail = email.replace(/[\r\n]/g, " ").trim();

  const adminClient = createAdminClient();
  const { error } = await adminClient.auth.admin.inviteUserByEmail(safeEmail, {
    data: {
      role,
      roastery_id: profile.roastery_id,
    },
  });

  if (error) {
    // Never expose Supabase internals
    const message = friendlyInviteError(error.message);
    return Response.json({ error: message }, { status: 500 });
  }

  return Response.json({ success: true }, { status: 200 });
}

function friendlyInviteError(raw: string): string {
  if (raw.includes("already registered")) {
    return "A user with that email already exists.";
  }
  if (raw.includes("rate limit") || raw.includes("429")) {
    return "Too many invites sent recently. Please wait a moment and try again.";
  }
  return "Could not send the invitation. Please try again.";
}
