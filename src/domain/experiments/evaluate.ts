import { subDays } from "date-fns";

import type {
  Experiment,
  ExperimentOutcome,
  PersonalSlo,
  Tracker,
  TrackerEntry,
} from "@/domain";
import {
  aggregateValues,
  entriesInWindow,
  evaluateGoal,
  getNumericEntryValue,
  getPeriodWindow,
  type DateWindow,
} from "@/domain/analytics";
import { dateFromKey, dateKey } from "@/domain/analytics/range";

function averageForWindow(
  tracker: Tracker,
  entries: TrackerEntry[],
  fieldId: string,
  window: DateWindow,
): { average: number | null; samples: number } {
  const values = entriesInWindow(
    entries.filter((entry) => entry.trackerId === tracker.id),
    window,
  )
    .map((entry) => getNumericEntryValue(tracker, entry, fieldId))
    .filter((value): value is number => value !== null);
  return {
    average: values.length ? aggregateValues(values, "average") : null,
    samples: values.length,
  };
}

export function evaluateExperiment(
  experiment: Experiment,
  tracker: Tracker,
  entries: TrackerEntry[],
  now = new Date(),
): ExperimentOutcome | null {
  if (experiment.status === "cancelled" || experiment.endDate > dateKey(now)) {
    return null;
  }
  const baselineEnd = subDays(dateFromKey(experiment.startDate), 1);
  const baselineStart = subDays(baselineEnd, experiment.baselineDays - 1);
  const baseline = averageForWindow(
    tracker,
    entries,
    experiment.fieldId,
    {
      start: dateKey(baselineStart),
      end: dateKey(baselineEnd),
    },
  );
  const trial = averageForWindow(
    tracker,
    entries,
    experiment.fieldId,
    {
      start: experiment.startDate,
      end: experiment.endDate,
    },
  );
  const changePercent =
    baseline.average && trial.average !== null
      ? ((trial.average - baseline.average) / Math.abs(baseline.average)) * 100
      : null;
  const enoughData = baseline.samples >= 5 && trial.samples >= 5;
  const meaningfulChange =
    changePercent !== null && Math.abs(changePercent) >= 5;
  let status: ExperimentOutcome["status"] = "inconclusive";
  if (enoughData && meaningfulChange) {
    const aligned =
      experiment.expectedDirection === "increase"
        ? changePercent! > 0
        : experiment.expectedDirection === "decrease"
          ? changePercent! < 0
          : Math.abs(changePercent!) < 10;
    status = aligned ? "improved" : "declined";
  }
  return {
    status,
    baselineAverage: baseline.average,
    experimentAverage: trial.average,
    changePercent:
      changePercent === null ? null : Math.round(changePercent * 10) / 10,
    baselineSamples: baseline.samples,
    experimentSamples: trial.samples,
    summary:
      status === "inconclusive"
        ? "The experiment does not have enough evidence for a confident conclusion."
        : status === "improved"
          ? "The observed change moved in the pre-registered direction."
          : "The observed change moved away from the pre-registered direction.",
    evaluatedAt: now.toISOString(),
  };
}

export type SloEvaluation = {
  successfulPeriods: number;
  evaluatedPeriods: number;
  successRate: number;
  allowedFailures: number;
  actualFailures: number;
  remainingErrorBudget: number;
  status: "healthy" | "at_risk" | "breached" | "forming";
};

function periodMeetsSlo(
  slo: PersonalSlo,
  tracker: Tracker,
  entries: TrackerEntry[],
  window: DateWindow,
): boolean | null {
  const values = entriesInWindow(
    entries.filter((entry) => entry.trackerId === tracker.id),
    window,
  )
    .map((entry) => getNumericEntryValue(tracker, entry, slo.fieldId))
    .filter((value): value is number => value !== null);
  if (!values.length) {
    return null;
  }
  const value =
    tracker.kind === "rating"
      ? aggregateValues(values, "average")
      : aggregateValues(values, "sum");
  return (
    evaluateGoal(
      {
        type: "target",
        target: slo.target,
        max: slo.max,
        direction: slo.direction,
        period: slo.period,
      },
      value,
    ).status === "met"
  );
}

export function evaluateSlo(
  slo: PersonalSlo,
  tracker: Tracker,
  entries: TrackerEntry[],
  now = new Date(),
  weekStartsOn: 0 | 1 = 1,
): SloEvaluation {
  const evaluations: boolean[] = [];
  for (let index = 1; index <= slo.windowPeriods; index += 1) {
    const anchor =
      slo.period === "week"
        ? new Date(now.getTime() - index * 7 * 86_400_000)
        : new Date(now.getFullYear(), now.getMonth() - index, 15);
    const window = getPeriodWindow(
      dateKey(anchor),
      slo.period,
      weekStartsOn,
    );
    const met = periodMeetsSlo(slo, tracker, entries, window);
    if (met !== null) {
      evaluations.push(met);
    }
  }
  const successfulPeriods = evaluations.filter(Boolean).length;
  const evaluatedPeriods = evaluations.length;
  const actualFailures = evaluatedPeriods - successfulPeriods;
  const allowedFailures = Math.floor(
    slo.windowPeriods * (1 - slo.requiredSuccessRate / 100),
  );
  const remainingErrorBudget = allowedFailures - actualFailures;
  const successRate = evaluatedPeriods
    ? (successfulPeriods / evaluatedPeriods) * 100
    : 0;
  return {
    successfulPeriods,
    evaluatedPeriods,
    successRate: Math.round(successRate),
    allowedFailures,
    actualFailures,
    remainingErrorBudget,
    status:
      evaluatedPeriods < 2
        ? "forming"
        : remainingErrorBudget < 0
          ? "breached"
          : remainingErrorBudget === 0
            ? "at_risk"
            : "healthy",
  };
}
