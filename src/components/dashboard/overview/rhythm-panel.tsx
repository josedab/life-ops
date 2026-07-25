"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function RhythmPanel({
  data,
}: {
  data: Array<{ date: string; label: string; value: number }>;
}) {
  return (
    <article className="panel min-h-[28rem] overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[var(--line)] px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <p className="eyebrow">Composite view</p>
          <h2 className="mt-2 font-display text-3xl text-[var(--ink)]">
            Daily rhythm
          </h2>
          <p className="mt-1 text-sm leading-6 text-[var(--ink-muted)]">
            Normalized progress across active trackers. Direction matters more
            than the exact score.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)]">
          <span className="size-2 rounded-full bg-[var(--accent-strong)]" />
          Current period remains open
        </span>
      </div>
      <div className="h-[22rem] px-2 pb-3 pt-5 sm:px-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="rhythmFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--chart-blue)"
                  stopOpacity={0.26}
                />
                <stop
                  offset="100%"
                  stopColor="var(--chart-blue)"
                  stopOpacity={0.015}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="var(--line)"
              strokeDasharray="3 5"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              minTickGap={24}
              tick={{ fill: "var(--ink-faint)", fontSize: 11 }}
            />
            <YAxis
              domain={[0, 100]}
              axisLine={false}
              tickLine={false}
              width={34}
              tick={{ fill: "var(--ink-faint)", fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                border: "1px solid var(--line-strong)",
                borderRadius: 12,
                background: "var(--paper)",
                color: "var(--ink)",
                boxShadow: "0 12px 30px rgba(16,20,19,.12)",
              }}
              formatter={(value) => [
                `${Math.round(Number(value))}%`,
                "Rhythm",
              ]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--chart-blue)"
              strokeWidth={2.4}
              fill="url(#rhythmFill)"
              activeDot={{ r: 5, fill: "var(--chart-blue)" }}
              animationDuration={450}
            />
          </AreaChart>
        </ResponsiveContainer>
        <p className="sr-only">
          The composite rhythm chart averages normalized daily progress across
          active trackers for the selected range.
        </p>
      </div>
    </article>
  );
}
