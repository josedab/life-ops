"use client";

import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { CorrelationTooltip } from "@/components/dashboard/widgets/tooltips";
import { buildCorrelation } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function CorrelationWidget({ widget }: { widget: DashboardWidget }) {
  const {
    trackers,
    entries,
    range: dashboardRange,
  } = useDashboardGrid();
  const primary = trackers.find((tracker) => tracker.id === widget.trackerId);
  const secondary = trackers.find(
    (tracker) => tracker.id === widget.secondaryTrackerId,
  );
  if (!primary || !secondary) {
    return <EmptyWidget message="Choose two trackers for this comparison." />;
  }
  const correlation = buildCorrelation(
    primary,
    secondary,
    entries,
    widget.range ?? dashboardRange,
    widget.fieldId,
    widget.secondaryFieldId,
  );
  if (correlation.coefficient === null) {
    return (
      <EmptyWidget
        message={
          correlation.suppressionReason === "constant_series"
            ? "These values do not vary enough to estimate a relationship."
            : `${Math.max(0, 14 - correlation.sampleSize)} more paired days are needed for this comparison.`
        }
      />
    );
  }

  return (
    <div className="relative h-full min-h-0 px-2 pb-2 pt-4">
      {correlation.coefficient !== null ? (
        <span className="absolute right-4 top-3 z-10 rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-mono text-[0.68rem] text-[var(--ink-muted)]">
          r {correlation.coefficient >= 0 ? "+" : ""}
          {correlation.coefficient.toFixed(2)}
        </span>
      ) : null}
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 18, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" />
          <XAxis
            type="number"
            dataKey="x"
            name={primary.name}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={secondary.name}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
            width={38}
          />
          <ZAxis range={[50, 50]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={<CorrelationTooltip primary={primary} secondary={secondary} />}
          />
          <Scatter data={correlation.points} fill={primary.color} fillOpacity={0.72} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
