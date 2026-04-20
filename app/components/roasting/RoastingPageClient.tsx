"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RoastHistoryTable from "@/app/components/roasting/RoastHistoryTable";
import type { RoastRecord, RoastFilter } from "@/lib/types";

interface RoastingPageClientProps {
  initialRoasts: RoastRecord[];
  initialTotal: number;
}

export default function RoastingPageClient({
  initialRoasts,
  initialTotal,
}: RoastingPageClientProps) {
  const router = useRouter();
  const [roasts, setRoasts] = useState<RoastRecord[]>(initialRoasts);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Partial<RoastFilter>>({});
  const [loading, setLoading] = useState(false);

  const fetchRoasts = useCallback(
    async (newPage: number, newFilters: Partial<RoastFilter>) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("page", String(newPage));
        if (newFilters.date_from) params.set("date_from", newFilters.date_from);
        if (newFilters.date_to) params.set("date_to", newFilters.date_to);
        if (newFilters.coffee_origin)
          params.set("coffee_origin", newFilters.coffee_origin);
        if (newFilters.processing_method)
          params.set("processing_method", newFilters.processing_method);
        if (newFilters.roaster_used)
          params.set("roaster_used", newFilters.roaster_used);

        const res = await fetch(`/api/roasting/list?${params}`);
        if (!res.ok) throw new Error("Failed to fetch roasts");
        const data: { data: RoastRecord[]; total: number } = await res.json();
        setRoasts(data.data);
        setTotal(data.total);
      } catch {
        // Keep existing data on error
      } finally {
        setLoading(false);
      }
    },
    []
  );

  function handlePageChange(newPage: number) {
    setPage(newPage);
    fetchRoasts(newPage, filters);
  }

  function handleFilterChange(newFilters: Partial<RoastFilter>) {
    const merged = { ...filters, ...newFilters };
    setFilters(merged);
    setPage(1);
    fetchRoasts(1, merged);
  }

  function handleRowClick(id: string) {
    router.push(`/roasting/${id}`);
  }

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-semibold text-slate-900">Roast History</h1>
        <Link
          href="/roasting/new"
          className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700"
        >
          Log New Roast
        </Link>
      </div>

      {loading && (
        <p className="text-sm text-slate-500 mb-4">Updating…</p>
      )}

      <RoastHistoryTable
        roasts={roasts}
        total={total}
        page={page}
        onPageChange={handlePageChange}
        onFilterChange={handleFilterChange}
        onRowClick={handleRowClick}
      />
    </div>
  );
}
