import { getRequiredProfile } from "@/lib/auth";
import { listLots } from "@/lib/tools/inventory";
import InventoryPageClient from "@/app/components/inventory/InventoryPageClient";

export default async function InventoryPage() {
  const { role, roasteryId } = await getRequiredProfile();

  let lots: Awaited<ReturnType<typeof listLots>> = [];
  try {
    lots = await listLots(roasteryId);
  } catch {
    // non-fatal — client shows empty state
  }

  return <InventoryPageClient initialLots={lots} userRole={role} />;
}
