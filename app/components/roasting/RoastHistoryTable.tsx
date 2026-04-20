"use client";

import { useState } from "react";
import type { RoastRecord, RoastFilter } from "@/lib/types";

interface RoastHistoryTableProps {
  roasts: RoastRecord[];
  total: number;
  page: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: Partial<RoastFilter>) => void;
  onRowClick: (id: string) => void;
}

const INPUT_CLASS =
  "rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20";

const PER_PAGE = 20;

export default function RoastHistoryTable({
  roasts,
  total,
  page,
  onPageChange,
  onFilterChange,
  onRowClick,
}: RoastHistoryTableProps) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [origin, setOrigin] = useState("");
  const [processing, setProcessing] = useState("");
  const [roaster, setRoaster] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  function handleApplyFilters() {
    onFilterChange({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      coffee_origin: origin || undefined,
      processing_method: processing || undefined,
      roaster_used: roaster || undefined,
    });
  }

  function formatDate(isoDate: string): string {
    return isoDate; // YYYY-MM-DD already readable; could be localized later
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Origin
            </label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Ethiopia"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Processing
            </label>
            <input
              type="text"
              value={processing}
              onChange={(e) => setProcessing(e.target.value)}
              placeholder="e.g. Washed"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Roaster
            </label>
            <input
              type="text"
              value={roaster}
              onChange={(e) => setRoaster(e.target.value)}
              placeholder="e.g. Drum Roaster 1"
              className={INPUT_CLASS}
            />
          </div>
          <button
            onClick={handleApplyFilters}
            className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {roasts.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No roasts recorded yet.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Date
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Origin
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Processing
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Roaster
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Green (kg)
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Drop Temp (°C)
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Drop Time (min)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roasts.map((roast) => (
                <tr
                  key={roast.id}
                  onClick={() => onRowClick(roast.id)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="px-4 py-3 text-slate-700">
                    {formatDate(roast.date)}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {roast.coffee_origin}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {roast.processing_method}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {roast.roaster_used}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                    {roast.green_weight_kg.toFixed(1)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                    {roast.drop_temp_c}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                    {roast.drop_time_min.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
            <span className="text-sm text-slate-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
