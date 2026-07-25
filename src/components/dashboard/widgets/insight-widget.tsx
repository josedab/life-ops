"use client";

import { Lightbulb } from "lucide-react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { buildCorrelation } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function InsightWidget({ widget }: { widget: DashboardWidget }) {
  const {
    trackers,
    entries,
    range: dashboardRange,
  } = useDashboardGrid();
  const primary =
    trackers.find((tracker) => tracker.id === widget.trackerId) ??
    trackers.find((tracker) => tracker.kind !== "journal");
  const secondary =
    trackers.find((tracker) => tracker.id === widget.secondaryTrackerId) ??
    trackers.find(
      (tracker) =>
        tracker.id !== primary?.id && tracker.kind !== "journal",
    );

  if (!primary || !secondary) {
    return <EmptyWidget message="Add two numeric trackers to surface a pattern." />;
  }
  const correlation = buildCorrelation(
    primary,
    secondary,
    entries,
    widget.range ?? dashboardRange,
    primary.primaryFieldId,
    secondary.primaryFieldId,
  );
  const coefficient = correlation.coefficient;
  const strength =
    coefficient === null
      ? "not ready"
      : Math.abs(coefficient) >= 0.6
        ? "strong"
        : Math.abs(coefficient) >= 0.35
          ? "moderate"
          : "light";

  return (
    <div className="flex h-full flex-col justify-between p-5">
      <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--ink)]">
        <Lightbulb className="size-5" aria-hidden="true" />
      </span>
      <div className="mt-5">
        <p className="font-display text-[clamp(1.35rem,2.2vw,2rem)] leading-tight text-[var(--ink)]">
          {coefficient === null
            ? `Keep logging ${primary.name.toLowerCase()} and ${secondary.name.toLowerCase()}.`
            : `${primary.name} and ${secondary.name.toLowerCase()} show a ${strength} ${
                coefficient >= 0 ? "positive" : "inverse"
              } relationship.`}
        </p>
        <p className="mt-3 text-xs leading-5 text-[var(--ink-faint)]">
          {correlation.sampleSize} paired days
          {correlation.confidenceInterval
            ? ` · 95% interval ${correlation.confidenceInterval[0].toFixed(2)} to ${correlation.confidenceInterval[1].toFixed(2)}`
            : ""}
          . Correlation is a prompt to investigate, not proof of causation.
        </p>
      </div>
    </div>
  );
}
