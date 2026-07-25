"use client";

import { useApp } from "@/components/app/app-provider";
import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { evaluateSlo, type DashboardWidget, type PersonalSlo } from "@/lib/domain";
import { titleCase } from "@/lib/utils";

function selectSlo(
  slos: PersonalSlo[],
  trackerId?: string,
): PersonalSlo | undefined {
  const candidates = trackerId
    ? slos.filter((slo) => slo.trackerId === trackerId)
    : slos;
  return (
    candidates.find((slo) => slo.active) ??
    candidates.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  );
}

/**
 * Shows the reliability of a personal SLO: success rate across evaluated
 * periods and the remaining error budget. Matches on the widget's tracker
 * when set, otherwise surfaces the most relevant active SLO.
 */
export function SloWidget({ widget }: { widget: DashboardWidget }) {
  const { trackers, entries } = useDashboardGrid();
  const { state } = useApp();
  const slo = selectSlo(state.slos, widget.trackerId);
  const tracker = slo
    ? trackers.find((item) => item.id === slo.trackerId)
    : undefined;

  if (!slo || !tracker) {
    return (
      <EmptyWidget message="Create a personal SLO in the Lab to track it here." />
    );
  }

  const evaluation = evaluateSlo(
    slo,
    tracker,
    entries,
    new Date(),
    state.preferences.weekStartsOn,
  );

  return (
    <div className="flex h-full flex-col justify-center gap-3 px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm font-semibold text-[var(--ink)]">
          {slo.title}
        </p>
        <span className="shrink-0 rounded-full bg-[var(--paper-raised)] px-2.5 py-1 text-[0.68rem] font-semibold text-[var(--ink-muted)]">
          {titleCase(evaluation.status)}
        </span>
      </div>
      <p className="font-mono text-[clamp(1.9rem,3vw,2.6rem)] font-semibold leading-none tracking-[-0.06em] text-[var(--ink)]">
        {evaluation.successRate}%
      </p>
      <p className="text-xs text-[var(--ink-faint)]">
        {evaluation.successfulPeriods}/{evaluation.evaluatedPeriods} periods met
        · error budget {evaluation.remainingErrorBudget}
      </p>
    </div>
  );
}
