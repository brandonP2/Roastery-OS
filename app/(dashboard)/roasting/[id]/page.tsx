import { notFound } from "next/navigation";
import Link from "next/link";
import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getRoastById } from "@/lib/tools/roasting";
import RoastDetailClient from "@/app/components/roasting/RoastDetailClient";
import type { CuppingSession, CuppingScores } from "@/lib/types";

interface RoastDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function RoastDetailPage({ params }: RoastDetailPageProps) {
  const { id } = await params;
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  let roast: Awaited<ReturnType<typeof getRoastById>>;
  try {
    roast = await getRoastById(id, roasteryId);
  } catch {
    notFound();
  }

  // Fetch linked cupping sessions
  const { data: rawCuppingSessions } = await supabase
    .from("cupping_sessions")
    .select(
      `id, roastery_id, roast_record_id, taster_id, session_date, tasting_notes, archived_at, created_at,
       cupping_scores(id, session_id, fragrance_aroma, flavor, aftertaste, acidity, body, balance, sweetness, clean_cup, uniformity, overall)`
    )
    .eq("roast_record_id", id)
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("session_date", { ascending: false });

  const cuppingSessions = (rawCuppingSessions ?? []).map((s) => {
    const scoresArr = s.cupping_scores as CuppingScores[] | null;
    const scores: CuppingScores | null = scoresArr?.[0] ?? null;
    return {
      session: {
        id: s.id,
        roastery_id: s.roastery_id as string,
        roast_record_id: s.roast_record_id as string,
        taster_id: s.taster_id as string,
        session_date: s.session_date as string,
        tasting_notes: s.tasting_notes as string | null,
        archived_at: s.archived_at as string | null,
        created_at: s.created_at as string,
      } satisfies CuppingSession,
      scores,
    };
  });

  const FIELD_CLASS = "text-sm font-medium text-slate-700";
  const VALUE_CLASS = "text-sm text-slate-900 mt-0.5";

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          {roast.coffee_origin}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {roast.date} · {roast.roaster_used}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Roast Details</h2>
        <div className="grid grid-cols-3 gap-x-8 gap-y-5">
          <div><p className={FIELD_CLASS}>Origin</p><p className={VALUE_CLASS}>{roast.coffee_origin}</p></div>
          <div><p className={FIELD_CLASS}>Processing Method</p><p className={VALUE_CLASS}>{roast.processing_method}</p></div>
          <div><p className={FIELD_CLASS}>Roaster Used</p><p className={VALUE_CLASS}>{roast.roaster_used}</p></div>
          <div><p className={FIELD_CLASS}>Green Weight (kg)</p><p className={VALUE_CLASS}>{Number(roast.green_weight_kg).toFixed(1)}</p></div>
          <div><p className={FIELD_CLASS}>Final Bean Weight (kg)</p><p className={VALUE_CLASS}>{Number(roast.final_bean_weight_kg).toFixed(1)}</p></div>
          <div><p className={FIELD_CLASS}>Charge Temp (°C)</p><p className={VALUE_CLASS}>{roast.charge_temp_c}</p></div>
          <div><p className={FIELD_CLASS}>Turning Point (min)</p><p className={VALUE_CLASS}>{Number(roast.turning_point_min).toFixed(1)}</p></div>
          <div><p className={FIELD_CLASS}>First Crack (min)</p><p className={VALUE_CLASS}>{Number(roast.first_crack_min).toFixed(1)}</p></div>
          <div><p className={FIELD_CLASS}>Drop Time (min)</p><p className={VALUE_CLASS}>{Number(roast.drop_time_min).toFixed(1)}</p></div>
          <div><p className={FIELD_CLASS}>Drop Temp (°C)</p><p className={VALUE_CLASS}>{roast.drop_temp_c}</p></div>
          {roast.notes && (
            <div className="col-span-3"><p className={FIELD_CLASS}>Roast Notes</p><p className={`${VALUE_CLASS} whitespace-pre-wrap`}>{roast.notes}</p></div>
          )}
          {roast.flavor_notes && (
            <div className="col-span-3"><p className={FIELD_CLASS}>Flavor Notes</p><p className={`${VALUE_CLASS} whitespace-pre-wrap`}>{roast.flavor_notes}</p></div>
          )}
        </div>
      </div>

      <RoastDetailClient roast={roast} />

      {/* Linked Cupping Sessions */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Cupping Sessions</h2>
        {cuppingSessions.length === 0 ? (
          <p className="text-sm text-slate-500">No cupping sessions yet for this roast.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {cuppingSessions.map(({ session, scores }) => (
              <div key={session.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm text-slate-700">{session.session_date}</p>
                </div>
                <div className="flex items-center gap-4">
                  {scores && (
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      {scores.overall}
                      <span className="text-slate-400 font-normal">/10</span>
                    </span>
                  )}
                  <Link
                    href={`/cupping/${session.id}`}
                    className="text-sm text-slate-500 hover:text-slate-800 hover:underline"
                  >
                    View &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
