import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import NewRoastPageClient from "@/app/components/roasting/NewRoastPageClient";

export default async function NewRoastPage() {
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();
  const { data: lots } = await supabase
    .from("inventory_lots")
    .select("id, origin, farm_producer")
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("origin");

  return (
    <NewRoastPageClient inventoryLots={lots ?? []} />
  );
}
