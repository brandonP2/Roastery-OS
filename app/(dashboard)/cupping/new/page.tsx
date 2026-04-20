import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import NewCuppingSessionClient from "@/app/components/cupping/NewCuppingSessionClient";

export default async function NewCuppingSessionPage() {
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  const { data: roastRecords } = await supabase
    .from("roast_records")
    .select("id, coffee_origin, date")
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("date", { ascending: false })
    .limit(100);

  const roastOptions = (roastRecords ?? []).map((r) => ({
    id: r.id as string,
    coffee_origin: r.coffee_origin as string,
    date: r.date as string,
  }));

  return <NewCuppingSessionClient roastOptions={roastOptions} />;
}
