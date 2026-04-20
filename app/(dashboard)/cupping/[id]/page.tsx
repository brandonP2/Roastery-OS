import { notFound } from "next/navigation";
import Link from "next/link";
import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import CuppingScoreCard from "@/app/components/cupping/CuppingScoreCard";
import type { CuppingSession, CuppingScores } from "@/lib/types";

interface CuppingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function CuppingDetailPage({ params }: CuppingDetailPageProps) {
  const { id } = await params;
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  const { data: raw } = await supabase
    .from("cupping_sessions")
    .select(
      `id, roastery_id, roast_record_id, taster_id, session_date, tasting_notes, archived_at, created_at,
       cupping_scores(id, session_id, fragrance_aroma, flavor, aftertaste, acidity, body, balance, sweetness, clean_cup, uniformity, overall),
       roast_records(id, coffee_origin, date)`
    )
    .eq("id", id)
    .eq("roastery_id", roasteryId)
    .single();

  if (!raw) notFound();

  const session: CuppingSession = {
    id: raw.id,
    roastery_id: raw.roastery_id as string,
    roast_record_id: raw.roast_record_id as string,
    taster_id: raw.taster_id as string,
    session_date: raw.session_date as string,
    tasting_notes: raw.tasting_notes as string | null,
    archived_at: raw.archived_at as string | null,
    created_at: raw.created_at as string,
  };

  const scoresArr = raw.cupping_scores as CuppingScores[] | null;
  const scores: CuppingScores | null = scoresArr?.[0] ?? null;

  const roastRecordRaw = raw.roast_records as unknown;
  const roastRecord = (Array.isArray(roastRecordRaw) ? roastRecordRaw[0] : roastRecordRaw) as { id: string; coffee_origin: string; date: string } | null;

  const FIELD_CLASS = "text-sm font-medium text-slate-700";
  const VALUE_CLASS = "text-sm text-slate-900 mt-0.5";

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            {roastRecord?.coffee_origin ?? "Cupping Session"}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{session.session_date}</p>
        </div>
        <Link
          href="/cupping"
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          &larr; All sessions
        </Link>
      </div>

      {/* Session Details */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Session Details</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          <div>
            <p className={FIELD_CLASS}>Session Date</p>
            <p className={VALUE_CLASS}>{session.session_date}</p>
          </div>
          {roastRecord && (
            <div>
              <p className={FIELD_CLASS}>Linked Roast</p>
              <Link
                href={`/roasting/${roastRecord.id}`}
                className="text-sm text-slate-900 hover:underline mt-0.5 block"
              >
                {roastRecord.coffee_origin} ({roastRecord.date}) &rarr;
              </Link>
            </div>
          )}
          {session.tasting_notes && (
            <div className="col-span-2">
              <p className={FIELD_CLASS}>Tasting Notes</p>
              <p className={`${VALUE_CLASS} whitespace-pre-wrap`}>{session.tasting_notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Scores */}
      {scores ? (
        <CuppingScoreCard scores={scores} />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          No scores recorded for this session.
        </div>
      )}
    </div>
  );
}
