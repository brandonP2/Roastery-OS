import { notFound } from "next/navigation";
import { getRequiredProfile } from "@/lib/auth";
import { getLotById, getLotHistory } from "@/lib/tools/inventory";
import LotDetailClient from "@/app/components/inventory/LotDetailClient";

interface LotDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function LotDetailPage({ params }: LotDetailPageProps) {
  const { id } = await params;
  const { role, roasteryId } = await getRequiredProfile();

  const lot = await getLotById(id, roasteryId);
  if (!lot) notFound();

  let movements: Awaited<ReturnType<typeof getLotHistory>> = [];
  try {
    movements = await getLotHistory(id, roasteryId);
  } catch {
    // non-fatal — history shows empty state
  }

  return (
    <LotDetailClient
      lot={lot}
      initialMovements={movements}
      userRole={role}
    />
  );
}
