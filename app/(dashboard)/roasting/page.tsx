import { getRequiredProfile } from "@/lib/auth";
import { listRoasts } from "@/lib/tools/roasting";
import RoastingPageClient from "@/app/components/roasting/RoastingPageClient";

export default async function RoastingPage() {
  const { roasteryId } = await getRequiredProfile();

  let initialRoasts = { data: [], total: 0, page: 1, per_page: 20 } as Awaited<ReturnType<typeof listRoasts>>;

  try {
    initialRoasts = await listRoasts({ page: 1, per_page: 20 }, roasteryId);
  } catch {
    // non-fatal — client will retry on filter change
  }

  return (
    <RoastingPageClient
      initialRoasts={initialRoasts.data}
      initialTotal={initialRoasts.total}
    />
  );
}
