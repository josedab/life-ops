import { subDays } from "date-fns";

import type { Annotation } from "@/domain/context";
import type { TrackerEntry } from "@/domain/entry";
import type { TimeRange } from "@/domain/common";
import type { Tracker } from "@/domain/tracker";
import {
  aggregateValues,
  buildDailySeries,
} from "@/domain/analytics/samples";
import {
  dateFromKey,
  dateKey,
} from "@/domain/analytics/range";

export type PersonalBaseline = {
  median: number;
  q1: number;
  q3: number;
  sampleSize: number;
};

function percentile(sorted: number[], position: number): number {
  if (!sorted.length) {
    return 0;
  }
  const index = (sorted.length - 1) * position;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) {
    return sorted[lower];
  }
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export function getPersonalBaseline(
  tracker: Tracker,
  entries: TrackerEntry[],
  fieldId = tracker.primaryFieldId,
  beforeDate: string,
  days = 28,
  annotations: Annotation[] = [],
): PersonalBaseline | null {
  const end = subDays(dateFromKey(beforeDate), 1);
  const start = subDays(end, days - 1);
  const values = buildDailySeries(
    tracker,
    entries,
    "all",
    fieldId,
    "average",
    end,
    annotations,
  )
    .filter(
      (point) =>
        point.date >= dateKey(start) &&
        point.date <= dateKey(end) &&
        point.hasData,
    )
    .map((point) => point.value)
    .toSorted((a, b) => a - b);
  if (values.length < 7) {
    return null;
  }
  return {
    median: percentile(values, 0.5),
    q1: percentile(values, 0.25),
    q3: percentile(values, 0.75),
    sampleSize: values.length,
  };
}

export type DayOfWeekEffect = {
  day: number;
  label: string;
  average: number;
  sampleSize: number;
};

export function getDayOfWeekEffects(
  tracker: Tracker,
  entries: TrackerEntry[],
  range: TimeRange,
  fieldId = tracker.primaryFieldId,
  now = new Date(),
): DayOfWeekEffect[] {
  const series = buildDailySeries(
    tracker,
    entries,
    range,
    fieldId,
    "average",
    now,
  );
  return Array.from({ length: 7 }, (_, day) => {
    const values = series
      .filter(
        (point) =>
          point.hasData && dateFromKey(point.date).getDay() === day,
      )
      .map((point) => point.value);
    return {
      day,
      label: dateFromKey(
        `2024-01-${String(day + 7).padStart(2, "0")}`,
      ).toLocaleDateString("en", { weekday: "short" }),
      average: aggregateValues(values, "average"),
      sampleSize: values.length,
    };
  });
}
