import { createClient } from "@/lib/supabase/server";
import type {
  CuppingSession,
  CuppingScores,
  PaginatedResponse,
} from "@/lib/types";
import type {
  CreateCuppingSessionRequest,
  ListCuppingSessionsQuery,
} from "@/lib/schemas";

// ---------------------------------------------------------------------------
// Friendly error mapper
// ---------------------------------------------------------------------------

export function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.toLowerCase().includes("foreign key") || msg.toLowerCase().includes("roast_record")) {
    return "The linked roast record was not found.";
  }
  if (msg.toLowerCase().includes("unique") || msg.toLowerCase().includes("duplicate")) {
    return "A cupping session already exists for this roast record.";
  }
  if (msg.toLowerCase().includes("not found")) {
    return "Record not found.";
  }
  return "Something went wrong. Please try again.";
}

// ---------------------------------------------------------------------------
// createSession
// Inserts cupping_sessions + cupping_scores sequentially.
// Returns the new session id.
// ---------------------------------------------------------------------------

export async function createSession(
  data: CreateCuppingSessionRequest,
  tasterId: string,
  roasteryId: string
): Promise<string> {
  const supabase = await createClient();

  // Insert the session row
  const { data: session, error: sessionError } = await supabase
    .from("cupping_sessions")
    .insert({
      roastery_id: roasteryId,
      roast_record_id: data.roast_record_id,
      taster_id: tasterId,
      session_date: data.session_date,
      tasting_notes: data.tasting_notes ?? null,
    })
    .select("id")
    .single();

  if (sessionError || !session) {
    throw new Error(friendlyError(sessionError ?? new Error("Insert returned no data")));
  }

  const sessionId = session.id as string;

  // Insert the scores row
  const { error: scoresError } = await supabase
    .from("cupping_scores")
    .insert({
      session_id: sessionId,
      ...data.scores,
    });

  if (scoresError) {
    // Best-effort cleanup: delete the orphaned session
    await supabase.from("cupping_sessions").delete().eq("id", sessionId);
    throw new Error(friendlyError(scoresError));
  }

  return sessionId;
}

// ---------------------------------------------------------------------------
// getSessionById
// Returns session + scores, or null if not found.
// ---------------------------------------------------------------------------

export async function getSessionById(
  id: string,
  roasteryId: string
): Promise<(CuppingSession & { scores: CuppingScores }) | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("cupping_sessions")
    .select(`*, scores:cupping_scores(*)`)
    .eq("id", id)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .single();

  if (error) {
    // PostgREST returns PGRST116 when no rows match .single()
    if (error.code === "PGRST116") return null;
    throw new Error(friendlyError(error));
  }

  if (!data) return null;

  const raw = data as CuppingSession & {
    scores: CuppingScores[] | CuppingScores | null;
  };

  const scores = Array.isArray(raw.scores) ? raw.scores[0] : raw.scores;
  if (!scores) throw new Error("Session scores record is missing.");

  return { ...raw, scores };
}

// ---------------------------------------------------------------------------
// listSessions
// Returns paginated sessions joined with roast_records for coffee_origin.
// ---------------------------------------------------------------------------

export async function listSessions(
  filters: ListCuppingSessionsQuery,
  roasteryId: string
): Promise<PaginatedResponse<CuppingSession & { scores: CuppingScores; coffee_origin: string; taster_name: string | null }>> {
  const supabase = await createClient();

  const { page, per_page, date_from, date_to, coffee_origin } = filters;
  const from = (page - 1) * per_page;
  const to = from + per_page - 1;

  let query = supabase
    .from("cupping_sessions")
    .select(
      `*, scores:cupping_scores(*), roast_record:roast_records(coffee_origin), taster:profiles!cupping_sessions_taster_id_fkey(full_name)`,
      { count: "exact" }
    )
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("session_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (date_from) query = query.gte("session_date", date_from);
  if (date_to) query = query.lte("session_date", date_to);
  if (coffee_origin) {
    query = query.ilike("roast_record.coffee_origin", `%${coffee_origin}%`);
  }

  const { data, error, count } = await query;

  if (error) throw new Error(friendlyError(error));

  type RawRow = CuppingSession & {
    scores: CuppingScores[] | CuppingScores | null;
    roast_record: { coffee_origin: string } | { coffee_origin: string }[] | null;
    taster: { full_name: string | null } | { full_name: string | null }[] | null;
  };

  const rows = (data ?? []) as RawRow[];

  const mapped = rows.map((row) => {
    const scores = Array.isArray(row.scores) ? row.scores[0] : row.scores;
    const roastRecord = Array.isArray(row.roast_record)
      ? row.roast_record[0]
      : row.roast_record;
    const tasterProfile = Array.isArray(row.taster) ? row.taster[0] : row.taster;

    return {
      ...row,
      scores: scores as CuppingScores,
      coffee_origin: roastRecord?.coffee_origin ?? "",
      taster_name: tasterProfile?.full_name ?? null,
    };
  });

  return {
    data: mapped,
    total: count ?? 0,
    page,
    per_page,
  };
}

// ---------------------------------------------------------------------------
// getSessionsByRoastId
// Returns all sessions for a given roast record.
// ---------------------------------------------------------------------------

export async function getSessionsByRoastId(
  roastId: string,
  roasteryId: string
): Promise<(CuppingSession & { scores: CuppingScores })[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("cupping_sessions")
    .select(`*, scores:cupping_scores(*)`)
    .eq("roast_record_id", roastId)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("session_date", { ascending: false });

  if (error) throw new Error(friendlyError(error));

  type RawRow = CuppingSession & {
    scores: CuppingScores[] | CuppingScores | null;
  };

  return ((data ?? []) as RawRow[]).map((row) => {
    const scores = Array.isArray(row.scores) ? row.scores[0] : row.scores;
    return { ...row, scores: scores as CuppingScores };
  });
}
