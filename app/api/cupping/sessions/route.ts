import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createCuppingSessionSchema,
  listCuppingSessionsSchema,
} from "@/lib/schemas";
import { createSession, listSessions } from "@/lib/tools/cupping";
import type { Profile } from "@/lib/types";

// ---------------------------------------------------------------------------
// POST /api/cupping/sessions
// Taster + Admin only. Creates a cupping session + scores.
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  // 1. Parse body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 2. Validate
  const parsed = createCuppingSessionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // 3. Auth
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

  const { roastery_id, role } = profile as Pick<Profile, "roastery_id" | "role">;

  // 4. Role check — taster + admin only
  if (role !== "taster" && role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // 5. Sanitize text fields at DB injection point
  const sanitized = {
    ...parsed.data,
    tasting_notes: parsed.data.tasting_notes?.replace(/[\r\n]/g, " "),
  };

  // 6. Create session
  try {
    const id = await createSession(sanitized, user.id, roastery_id);
    return Response.json({ id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// GET /api/cupping/sessions
// Any authenticated user. Returns paginated sessions with scores + origin.
// ---------------------------------------------------------------------------

export async function GET(req: NextRequest) {
  // 1. Parse query params
  const { searchParams } = new URL(req.url);
  const queryObj: Record<string, string> = {};
  searchParams.forEach((value, key) => { queryObj[key] = value; });

  const parsed = listCuppingSessionsSchema.safeParse(queryObj);
  if (!parsed.success) {
    return Response.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  // 2. Auth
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

  // 3. List sessions
  try {
    const result = await listSessions(parsed.data, roastery_id);
    return Response.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
