import { getRequiredProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import NewOrderPageClient from "@/app/components/orders/NewOrderPageClient";

export default async function NewOrderPage() {
  const { roasteryId } = await getRequiredProfile();

  const supabase = await createClient();

  const { data: rawLots } = await supabase
    .from("inventory_lots")
    .select("id, origin, current_weight_kg")
    .eq("roastery_id", roasteryId)
    .is("archived_at", null)
    .order("origin");

  const lotOptions = (rawLots ?? []).map((l) => ({
    id: l.id as string,
    origin: l.origin as string,
    current_weight_kg: l.current_weight_kg as number,
  }));

  return <NewOrderPageClient lotOptions={lotOptions} />;
}
