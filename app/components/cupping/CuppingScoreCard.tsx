import type { CuppingScores } from "@/lib/types";

interface CuppingScoreCardProps {
  scores: CuppingScores;
}

const ATTRIBUTES: { key: keyof Omit<CuppingScores, "id" | "session_id">; label: string }[] = [
  { key: "fragrance_aroma", label: "Fragrance / Aroma" },
  { key: "flavor", label: "Flavor" },
  { key: "aftertaste", label: "Aftertaste" },
  { key: "acidity", label: "Acidity" },
  { key: "body", label: "Body" },
  { key: "balance", label: "Balance" },
  { key: "sweetness", label: "Sweetness" },
  { key: "clean_cup", label: "Clean Cup" },
  { key: "uniformity", label: "Uniformity" },
  { key: "overall", label: "Overall" },
];

export default function CuppingScoreCard({ scores }: CuppingScoreCardProps) {
  const total = ATTRIBUTES.reduce((sum, attr) => sum + scores[attr.key], 0);

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-stone-900">SCA Scores</h2>
        <div className="text-right">
          <span className="text-xs font-medium text-stone-500 uppercase tracking-wide">
            Total
          </span>
          <p className="text-2xl font-bold text-stone-900 tabular-nums leading-none mt-0.5">
            {total}
            <span className="text-sm font-normal text-stone-400">/100</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-5">
        {ATTRIBUTES.map((attr) => (
          <div key={attr.key} className="flex flex-col">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wide">
              {attr.label}
            </span>
            <span className="text-xl font-semibold text-stone-900 tabular-nums mt-0.5">
              {scores[attr.key]}
              <span className="text-sm font-normal text-stone-400">/10</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
