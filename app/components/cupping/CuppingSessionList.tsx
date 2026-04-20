"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CuppingSession, CuppingScores } from "@/lib/types";

type SessionRow = CuppingSession & { scores: CuppingScores; coffee_origin: string; taster_name: string | null };

interface CuppingSessionListProps {
  sessions: SessionRow[];
  total: number;
  page: number;
  perPage: number;
}

type SortDir = "asc" | "desc";

const TH_CLASS =
  "text-left bg-stone-50 text-xs font-medium text-stone-500 uppercase tracking-wide px-4 py-3";

export default function CuppingSessionList({
  sessions,
  total,
  page,
  perPage,
}: CuppingSessionListProps) {
  const router = useRouter();
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = [...sessions].sort((a, b) => {
    return sortDir === "desc"
      ? b.session_date.localeCompare(a.session_date)
      : a.session_date.localeCompare(b.session_date);
  });

  function toggleSort() {
    setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
        No cupping sessions recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200">
              <th className={TH_CLASS}>
                <button
                  onClick={toggleSort}
                  className="flex items-center gap-1 hover:text-stone-700"
                >
                  Date
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    {sortDir === "desc" ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                    )}
                  </svg>
                </button>
              </th>
              <th className={TH_CLASS}>Coffee Origin</th>
              <th className={TH_CLASS}>Taster</th>
              <th className={`${TH_CLASS} text-right`}>Overall Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {sorted.map((session) => (
              <tr
                key={session.id}
                onClick={() => router.push(`/cupping/${session.id}`)}
                className="hover:bg-stone-50 cursor-pointer"
              >
                <td className="px-4 py-3 text-stone-700 tabular-nums">
                  {session.session_date}
                </td>
                <td className="px-4 py-3 text-stone-900 font-medium">
                  {session.coffee_origin}
                </td>
                <td className="px-4 py-3 text-stone-500">
                  {session.taster_name ?? "Unknown"}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-stone-900 font-semibold">
                  {session.scores.overall}
                  <span className="text-stone-400 font-normal">/10</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-stone-500">
          <span>
            Page {page} of {totalPages} &middot; {total} sessions
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => router.push(`?page=${page - 1}`)}
              className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => router.push(`?page=${page + 1}`)}
              className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
