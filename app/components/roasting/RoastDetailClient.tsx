"use client";

import { useState } from "react";
import CheckpointChart from "@/app/components/roasting/CheckpointChart";
import GhostSelector from "@/app/components/roasting/GhostSelector";
import type { CheckpointData, RoastRecord } from "@/lib/types";

interface RoastDetailClientProps {
  roast: RoastRecord;
}

export default function RoastDetailClient({ roast }: RoastDetailClientProps) {
  const [ghostData, setGhostData] = useState<CheckpointData | null>(null);
  const [ghostLabel, setGhostLabel] = useState<string | undefined>(undefined);

  const currentCheckpoint: CheckpointData = {
    roast_record_id: roast.id,
    charge_temp_c: roast.charge_temp_c,
    turning_point_min: roast.turning_point_min,
    first_crack_min: roast.first_crack_min,
    drop_time_min: roast.drop_time_min,
    drop_temp_c: roast.drop_temp_c,
  };

  function handleGhostSelect(checkpoint: CheckpointData | null, label: string | null) {
    setGhostData(checkpoint);
    setGhostLabel(label ?? undefined);
  }

  return (
    <div className="space-y-6">
      {/* Ghost selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <GhostSelector
          origin={roast.coffee_origin}
          currentRoastId={roast.id}
          onGhostSelect={handleGhostSelect}
        />
      </div>

      {/* Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Roast Curve
        </h2>
        <CheckpointChart
          data={currentCheckpoint}
          ghost={ghostData ?? undefined}
          ghostLabel={ghostLabel}
        />
      </div>
    </div>
  );
}
