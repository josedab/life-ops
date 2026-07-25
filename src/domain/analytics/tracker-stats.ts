import type { Annotation } from "@/domain/context";
import type { Aggregation } from "@/domain/dashboard";
import type { TrackerEntry } from "@/domain/entry";
import type { TimeRange } from "@/domain/common";
import type { Tracker } from "@/domain/tracker";
import { evaluateGoal } from "@/domain/analytics/goals";
import {
  aggregateValues,
  buildDailySeries,
  entriesForTracker,
  getNumericEntryValue,
  type SeriesPoint,
} from "@/domain/analytics/samples";
import { getPeriodWindow } from "@/domain/analytics/range";
import { clamp } from "@/lib/utils";

export type TrendReason =
  | "insufficient_previous"
  | "insufficient_current"
  | "zero_baseline";

export type TrackerStats = {
  total: number;
  average: number;
  latest: number;
  activeDays: number;
  totalDays: number;
  coverageRate: number;
  attainmentRate: number | null;
  completionRate: number;
  currentStreak: number;
  bestStreak: number;
  trendPercent: number | null;
  trendReason: TrendReason | null;
};

function dayMeetsGoal(tracker: Tracker, point: SeriesPoint): boolean {
  if (!point.hasData) {
    return false;
  }
  if (!tracker.goal || tracker.goal.type === "frequency") {
    return point.value > 0;
  }
  return evaluateGoal(tracker.goal, point.value).status === "met";
}

function getStreaks(
  tracker: Tracker,
  series: SeriesPoint[],
): { current: number; best: number } {
  let best = 0;
  let running = 0;
  for (const point of series) {
    if (dayMeetsGoal(tracker, point)) {
      running += 1;
      best = Math.max(best, running);
    } else {
      running = 0;
    }
  }
  let cursor = series.length - 1;
  if (cursor >= 0 && !dayMeetsGoal(tracker, series[cursor])) {
    cursor -= 1;
  }
  let current = 0;
  while (cursor >= 0 && dayMeetsGoal(tracker, series[cursor])) {
    current += 1;
    cursor -= 1;
  }
  return { current, best };
}

function calculateFrequencyAttainment(
  tracker: Tracker,
  series: SeriesPoint[],
  weekStartsOn: 0 | 1,
): number | null {
  const goal = tracker.goal;
  if (!goal || goal.type !== "frequency") {
    return null;
  }
  const periods = new Map<string, SeriesPoint[]>();
  for (const point of series) {
    const window = getPeriodWindow(point.date, goal.period, weekStartsOn);
    periods.set(window.start, [...(periods.get(window.start) ?? []), point]);
  }
  const completePeriods = [...periods.values()].filter((points) =>
    Boolean(points.at(-1)?.complete),
  );
  if (!completePeriods.length) {
    return null;
  }
  const met = completePeriods.filter(
    (points) => points.filter((point) => point.value > 0).length >= goal.target,
  ).length;
  return (met / completePeriods.length) * 100;
}

function calculateDailyAttainment(
  tracker: Tracker,
  series: SeriesPoint[],
): number | null {
  if (!tracker.goal || tracker.goal.type === "frequency") {
    return null;
  }
  const evaluated = series.filter((point) => point.hasData && point.complete);
  if (!evaluated.length) {
    return null;
  }
  const met = evaluated.filter(
    (point) => evaluateGoal(tracker.goal!, point.value).status === "met",
  ).length;
  return (met / evaluated.length) * 100;
}

function calculateTrend(series: SeriesPoint[]): {
  value: number | null;
  reason: TrendReason | null;
} {
  if (series.length < 4) {
    return { value: null, reason: "insufficient_previous" };
  }
  const midpoint = Math.floor(series.length / 2);
  const previous = series
    .slice(0, midpoint)
    .filter((point) => point.hasData)
    .map((point) => point.value);
  const current = series
    .slice(midpoint)
    .filter((point) => point.hasData)
    .map((point) => point.value);
  if (previous.length < 2) {
    return { value: null, reason: "insufficient_previous" };
  }
  if (current.length < 2) {
    return { value: null, reason: "insufficient_current" };
  }
  const previousAverage = aggregateValues(previous, "average");
  if (previousAverage === 0) {
    return { value: null, reason: "zero_baseline" };
  }
  const currentAverage = aggregateValues(current, "average");
  return {
    value:
      Math.round(
        (((currentAverage - previousAverage) / Math.abs(previousAverage)) *
          100) *
          10,
      ) / 10,
    reason: null,
  };
}

export function getTrackerStats(
  tracker: Tracker,
  entries: TrackerEntry[],
  range: TimeRange,
  fieldId?: string,
  requestedAggregation?: Aggregation,
  now = new Date(),
  annotations: Annotation[] = [],
  weekStartsOn: 0 | 1 = 1,
): TrackerStats {
  const trackerEntries = entriesForTracker(tracker.id, entries, range, now);
  const values = trackerEntries
    .map((entry) => getNumericEntryValue(tracker, entry, fieldId))
    .filter((value): value is number => value !== null);
  const series = buildDailySeries(
    tracker,
    entries,
    range,
    fieldId,
    requestedAggregation,
    now,
    annotations,
  );
  const activeDays = series.filter(
    (point) => point.hasData && point.value > 0,
  ).length;
  const loggedDays = series.filter((point) => point.hasData).length;
  const totalDays = series.length;
  const coverageRate = totalDays
    ? clamp((loggedDays / totalDays) * 100, 0, 100)
    : 0;
  const attainmentRate =
    tracker.goal?.type === "frequency"
      ? calculateFrequencyAttainment(tracker, series, weekStartsOn)
      : calculateDailyAttainment(tracker, series);
  const streaks = getStreaks(tracker, series);
  const trend = calculateTrend(series);
  return {
    total: aggregateValues(values, "sum"),
    average: aggregateValues(values, "average"),
    latest: values.at(-1) ?? 0,
    activeDays,
    totalDays,
    coverageRate,
    attainmentRate,
    completionRate: attainmentRate ?? coverageRate,
    currentStreak: streaks.current,
    bestStreak: streaks.best,
    trendPercent: trend.value,
    trendReason: trend.reason,
  };
}
