import { format } from "date-fns";

import type { Annotation } from "@/domain/context";
import type { Aggregation } from "@/domain/dashboard";
import type { TrackerEntry } from "@/domain/entry";
import type {
  Tracker,
  TrackerField,
} from "@/domain/tracker";
import type { TimeRange } from "@/domain/common";
import {
  dateFromKey,
  getRangeWindow,
  isDateInWindow,
  listDateKeys,
  type DateWindow,
} from "@/domain/analytics/range";

export type SeriesPoint = {
  date: string;
  label: string;
  value: number;
  hasData: boolean;
  complete: boolean;
};

const ACTIVE_ENTRY_STATUSES = new Set<TrackerEntry["status"]>(["logged"]);

export function getTrackerField(
  tracker: Tracker,
  fieldId?: string,
): TrackerField | undefined {
  return tracker.fields.find(
    (field) => field.id === (fieldId ?? tracker.primaryFieldId),
  );
}

export function isEntryActive(entry: TrackerEntry): boolean {
  return !entry.deletedAt && ACTIVE_ENTRY_STATUSES.has(entry.status);
}

export function getNumericEntryValue(
  tracker: Tracker,
  entry: TrackerEntry,
  fieldId?: string,
): number | null {
  const field = getTrackerField(tracker, fieldId);
  if (!field) {
    return null;
  }
  const value = entry.values[field.id];
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (Array.isArray(value)) {
    return field.options?.length
      ? (value.length / field.options.length) * 100
      : value.length;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function entriesInWindow(
  entries: TrackerEntry[],
  window: DateWindow,
  options: { includePlanned?: boolean; includeDeleted?: boolean } = {},
): TrackerEntry[] {
  return entries.filter((entry) => {
    if (!options.includeDeleted && entry.deletedAt) {
      return false;
    }
    if (!options.includePlanned && entry.status === "planned") {
      return false;
    }
    return isDateInWindow(entry.localDate, window);
  });
}

export function entriesInRange(
  entries: TrackerEntry[],
  range: TimeRange,
  now = new Date(),
): TrackerEntry[] {
  const active = entries.filter(isEntryActive);
  const earliest = active.toSorted((a, b) =>
    a.localDate.localeCompare(b.localDate),
  )[0]?.localDate;
  const window = getRangeWindow(range, now, earliest);
  return window ? entriesInWindow(active, window) : [];
}

export function entriesForTracker(
  trackerId: string,
  entries: TrackerEntry[],
  range: TimeRange,
  now = new Date(),
): TrackerEntry[] {
  return entriesInRange(entries, range, now).filter(
    (entry) => entry.trackerId === trackerId,
  );
}

export function plannedEntriesForTracker(
  trackerId: string,
  entries: TrackerEntry[],
  fromDate: string,
): TrackerEntry[] {
  return entries
    .filter(
      (entry) =>
        !entry.deletedAt &&
        entry.status === "planned" &&
        entry.trackerId === trackerId &&
        entry.localDate >= fromDate,
    )
    .toSorted((a, b) => a.occurredAt.localeCompare(b.occurredAt));
}

export function inferAggregation(
  tracker: Tracker,
  requested?: Aggregation,
): Aggregation {
  if (requested) {
    return requested;
  }
  if (tracker.kind === "rating") {
    return "average";
  }
  if (tracker.kind === "habit" || tracker.kind === "checklist") {
    return "completion";
  }
  return "sum";
}

export function aggregateValues(
  values: number[],
  aggregation: Aggregation,
): number {
  if (!values.length) {
    return 0;
  }
  switch (aggregation) {
    case "average":
    case "completion":
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    case "count":
      return values.length;
    case "latest":
      return values.at(-1) ?? 0;
    case "sum":
      return values.reduce((sum, value) => sum + value, 0);
  }
}

function shouldTreatMissingAsZero(tracker: Tracker): boolean {
  return tracker.kind === "habit" || tracker.kind === "checklist";
}

function isExcludedByAnnotation(
  date: string,
  annotations: Annotation[],
  trackerId: string,
): boolean {
  return annotations.some(
    (annotation) =>
      annotation.excludeFromBaselines &&
      date >= annotation.startDate &&
      date <= (annotation.endDate ?? annotation.startDate) &&
      (!annotation.trackerIds?.length ||
        annotation.trackerIds.includes(trackerId)),
  );
}

export function buildDailySeries(
  tracker: Tracker,
  entries: TrackerEntry[],
  range: TimeRange,
  fieldId?: string,
  requestedAggregation?: Aggregation,
  now = new Date(),
  annotations: Annotation[] = [],
): SeriesPoint[] {
  const trackerEntries = entries
    .filter(
      (entry) =>
        isEntryActive(entry) &&
        entry.trackerId === tracker.id &&
        !isExcludedByAnnotation(entry.localDate, annotations, tracker.id),
    )
    .toSorted((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  const earliest = trackerEntries[0]?.localDate;
  const window = getRangeWindow(range, now, earliest);
  if (!window) {
    return [];
  }

  const aggregation = inferAggregation(tracker, requestedAggregation);
  const grouped = new Map<string, number[]>();
  for (const entry of entriesInWindow(trackerEntries, window)) {
    const value = getNumericEntryValue(tracker, entry, fieldId);
    if (value === null) {
      continue;
    }
    const bucket = grouped.get(entry.localDate) ?? [];
    bucket.push(value);
    grouped.set(entry.localDate, bucket);
  }

  const nowKey = format(now, "yyyy-MM-dd");
  return listDateKeys(window).map((date) => {
    const values = grouped.get(date) ?? [];
    const missingAsZero = shouldTreatMissingAsZero(tracker);
    const hasData = values.length > 0 || missingAsZero;
    return {
      date,
      label:
        range === "7d"
          ? format(dateFromKey(date), "EEE")
          : range === "year" || range === "all"
            ? format(dateFromKey(date), "MMM d")
            : format(dateFromKey(date), "d MMM"),
      value: values.length
        ? Math.round(aggregateValues(values, aggregation) * 10) / 10
        : 0,
      hasData,
      complete: date < nowKey,
    };
  });
}
