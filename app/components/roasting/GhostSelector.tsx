"use client";

import { useEffect, useState } from "react";
import type { CheckpointData } from "@/lib/types";

interface GhostOption {
  id: string;
  date: string;
  roaster_used: string;
}

interface GhostSelectorProps {
  origin: string;
  currentRoastId: string;
  onGhostSelect: (checkpoint: CheckpointData | null, label: string | null) => void;
}

type UIState = "loading" | "loaded" | "error";

export default function GhostSelector({
  origin,
  currentRoastId,
  onGhostSelect,
}: GhostSelectorProps) {
  const [options, setOptions] = useState<GhostOption[]>([]);
  const [uiState, setUiState] = useState<UIState>("loading");
  const [selected, setSelected] = useState<string>("");
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      setUiState("loading");
      try {
        const params = new URLSearchParams({
          origin,
          excludeId: currentRoastId,
        });
        const res = await fetch(`/api/roasting/ghost-options?${params}`);
        if (!res.ok) throw new Error("Failed to fetch ghost options");
        const data: GhostOption[] = await res.json();
        if (!cancelled) {
          setOptions(data);
          setUiState("loaded");
        }
      } catch {
        if (!cancelled) {
          setUiState("error");
        }
      }
    }

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [origin, currentRoastId]);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value;
    setSelected(value);

    if (!value) {
      onGhostSelect(null, null);
      return;
    }

    const selectedOption = options.find((o) => o.id === value);
    const label = selectedOption
      ? `${selectedOption.date} — ${selectedOption.roaster_used}`
      : null;

    setFetching(true);
    try {
      const res = await fetch(`/api/roasting/${value}`);
      if (!res.ok) throw new Error("Failed to fetch roast");
      const roast = await res.json();
      const checkpoint: CheckpointData = {
        roast_record_id: roast.id,
        charge_temp_c: roast.charge_temp_c,
        turning_point_min: roast.turning_point_min,
        first_crack_min: roast.first_crack_min,
        drop_time_min: roast.drop_time_min,
        drop_temp_c: roast.drop_temp_c,
      };
      onGhostSelect(checkpoint, label);
    } catch {
      onGhostSelect(null, null);
    } finally {
      setFetching(false);
    }
  }

  if (uiState === "error") {
    return (
      <p className="text-sm text-red-600">Could not load past roasts.</p>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor="ghost-selector"
        className="text-sm font-medium text-stone-700 whitespace-nowrap"
      >
        Ghost overlay:
      </label>
      <select
        id="ghost-selector"
        value={selected}
        onChange={handleChange}
        disabled={uiState === "loading" || fetching}
        className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <option value="">No ghost overlay</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.date} — {opt.roaster_used}
          </option>
        ))}
      </select>
      {fetching && (
        <span className="text-xs text-stone-500 whitespace-nowrap">
          Loading…
        </span>
      )}
    </div>
  );
}
