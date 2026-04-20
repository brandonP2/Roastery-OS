"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import type { CheckpointData, ChartPoint } from "@/lib/types";

interface CheckpointChartProps {
  data: CheckpointData;
  ghost?: CheckpointData;
  ghostLabel?: string;
}

function buildChartPoints(d: CheckpointData): ChartPoint[] {
  return [
    {
      time_min: 0,
      // Charge temp at time 0
      temp_c: d.charge_temp_c,
      label: "Charge",
    },
    {
      time_min: d.turning_point_min,
      // Turning point temp not stored — reuse charge_temp_c as placeholder
      temp_c: d.charge_temp_c,
      label: "Turning Point",
    },
    {
      time_min: d.first_crack_min,
      // First crack temp not stored — estimated as 90% of drop temp
      temp_c: d.drop_temp_c * 0.9,
      label: "First Crack",
    },
    {
      time_min: d.drop_time_min,
      temp_c: d.drop_temp_c,
      label: "Drop",
    },
  ];
}

interface MergedPoint {
  time_min: number;
  current?: number;
  ghost?: number;
}

function mergePoints(
  current: ChartPoint[],
  ghost: ChartPoint[] | null
): MergedPoint[] {
  const allTimes = Array.from(
    new Set([
      ...current.map((p) => p.time_min),
      ...(ghost ?? []).map((p) => p.time_min),
    ])
  ).sort((a, b) => a - b);

  return allTimes.map((t) => {
    const cur = current.find((p) => p.time_min === t);
    const gh = ghost?.find((p) => p.time_min === t);
    return {
      time_min: t,
      ...(cur !== undefined ? { current: cur.temp_c } : {}),
      ...(gh !== undefined ? { ghost: gh.temp_c } : {}),
    };
  });
}

export default function CheckpointChart({
  data,
  ghost,
  ghostLabel,
}: CheckpointChartProps) {
  const currentPoints = buildChartPoints(data);
  const ghostPoints = ghost ? buildChartPoints(ghost) : null;
  const merged = mergePoints(currentPoints, ghostPoints);

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={merged}
          margin={{ top: 8, right: 24, left: 8, bottom: 24 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="time_min"
            type="number"
            domain={["dataMin", "dataMax"]}
            label={{
              value: "Time (min)",
              position: "insideBottom",
              offset: -16,
              fontSize: 12,
              fill: "#64748b",
            }}
            tickFormatter={(v: number) => String(v)}
            tick={{ fontSize: 11, fill: "#64748b" }}
          />
          <YAxis
            label={{
              value: "Temp (°C)",
              angle: -90,
              position: "insideLeft",
              offset: 12,
              fontSize: 12,
              fill: "#64748b",
            }}
            tick={{ fontSize: 11, fill: "#64748b" }}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              borderColor: "#e2e8f0",
            }}
            formatter={(value, name) => [
              typeof value === "number" ? `${value.toFixed(1)} °C` : String(value ?? ""),
              name === "current" ? "Current roast" : ghostLabel ?? "Ghost",
            ]}
            labelFormatter={(label) => `${label} min`}
          />
          <Legend
            formatter={(value: unknown) =>
              value === "current"
                ? "Current roast"
                : ghostLabel ?? "Ghost roast"
            }
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          />

          {/* Current roast — solid slate-800 */}
          <Line
            type="monotone"
            dataKey="current"
            stroke="#1e293b"
            strokeWidth={2}
            dot={{ r: 4, fill: "#1e293b", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            connectNulls
          />

          {/* Ghost overlay — dashed amber-500 */}
          {ghost && (
            <Line
              type="monotone"
              dataKey="ghost"
              stroke="#f59e0b"
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={{ r: 4, fill: "#f59e0b", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
              connectNulls
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
