"use client";

import { useApp } from "@/components/app/app-provider";
import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import {
  evaluateExperiment,
  type DashboardWidget,
  type Experiment,
} from "@/lib/domain";
import { titleCase } from "@/lib/utils";

function selectExperiment(
  experiments: Experiment[],
  trackerId?: string,
): Experiment | undefined {
  const candidates = trackerId
    ? experiments.filter((experiment) => experiment.trackerId === trackerId)
    : experiments;
  return (
    candidates.find((experiment) => experiment.status === "running") ??
    candidates.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  );
}

/**
 * Shows the pre-registered outcome of a personal experiment: whether the
 * observed change during the trial window moved in the expected direction.
 * Matches on the widget's tracker when set, otherwise surfaces the most
 * recently updated experiment.
 */
export function ExperimentWidget({ widget }: { widget: DashboardWidget }) {
  const { trackers, entries } = useDashboardGrid();
  const { state } = useApp();
  const experiment = selectExperiment(state.experiments, widget.trackerId);
  const tracker = experiment
    ? trackers.find((item) => item.id === experiment.trackerId)
    : undefined;

  if (!experiment || !tracker) {
    return (
      <EmptyWidget message="Pre-register an experiment in the Lab to see it here." />
    );
  }

  const outcome = experiment.outcome ?? evaluateExperiment(experiment, tracker, entries);

  if (!outcome) {
    return <EmptyWidget message={`${experiment.title} has not concluded yet.`} />;
  }

  return (
    <div className="flex h-full flex-col justify-between gap-3 px-5 py-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-semibold text-[var(--ink)]">
            {experiment.title}
          </p>
          <span className="shrink-0 rounded-full bg-[var(--paper-raised)] px-2.5 py-1 text-[0.68rem] font-semibold text-[var(--ink-muted)]">
            {titleCase(outcome.status)}
          </span>
        </div>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
          {outcome.summary}
        </p>
      </div>
      <p className="text-xs leading-5 text-[var(--ink-faint)]">
        Baseline n={outcome.baselineSamples}; trial n={outcome.experimentSamples}
        {outcome.changePercent !== null
          ? `; change ${outcome.changePercent > 0 ? "+" : ""}${outcome.changePercent}%`
          : ""}
      </p>
    </div>
  );
}
