import Link from "next/link";
import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import CuppingSessionList from "@/app/components/cupping/CuppingSessionList";
import type { CuppingSession, CuppingScores } from "@/lib/types";

type SessionRow = CuppingSession & { scores: CuppingScores; coffee_origin: string; taster_name: string | null };

export default async function CuppingPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { roasteryId, role } = await getRequiredProfile();
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam ?? "1"));
  const perPage = 20;

  const supabase = await createClient();

  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  const { data: rawSessions, count } = await supabase
    .from("cupping_sessions")
    .select(
      `id, roastery_id, roast_record_id, taster_id, session_date, tasting_notes, archived_at, created_at,
       cupping_scores(id, session_id, fragrance_aroma, flavor, aftertaste, acidity, body, balance, sweetness, clean_cup, uniformity, overall),
       roast_records(coffee_origin),
       taster:profiles!cupping_sessions_taster_id_fkey(full_name)`,
      { count: "exact" }
    )
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("session_date", { ascending: false })
    .range(from, to);

  const sessions: SessionRow[] = (rawSessions ?? []).map((s) => {
    const scoresArr = s.cupping_scores as CuppingScores[] | null;
    const roastRecordRaw = s.roast_records as unknown;
    const roastRecord = (Array.isArray(roastRecordRaw) ? roastRecordRaw[0] : roastRecordRaw) as { coffee_origin: string } | null;
    const tasterRaw = s.taster as unknown;
    const tasterProfile = (Array.isArray(tasterRaw) ? tasterRaw[0] : tasterRaw) as { full_name: string | null } | null;
    const scores: CuppingScores = scoresArr?.[0] ?? {
      id: "",
      session_id: s.id,
      fragrance_aroma: 0,
      flavor: 0,
      aftertaste: 0,
      acidity: 0,
      body: 0,
      balance: 0,
      sweetness: 0,
      clean_cup: 0,
      uniformity: 0,
      overall: 0,
    };
    return {
      id: s.id,
      roastery_id: s.roastery_id as string,
      roast_record_id: s.roast_record_id as string,
      taster_id: s.taster_id as string,
      session_date: s.session_date as string,
      tasting_notes: s.tasting_notes as string | null,
      archived_at: s.archived_at as string | null,
      created_at: s.created_at as string,
      scores,
      coffee_origin: roastRecord?.coffee_origin ?? "Unknown",
      taster_name: tasterProfile?.full_name ?? null,
    };
  });

  const canCreateSession = role === "taster" || role === "admin";

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-stone-900">Cupping Sessions</h1>
        {canCreateSession && (
          <Link
            href="/cupping/new"
            className="bg-stone-900 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-stone-700"
          >
            New Session
          </Link>
        )}
      </div>

      <CuppingSessionList
        sessions={sessions}
        total={count ?? 0}
        page={page}
        perPage={perPage}
      />
    </div>
  );
}
