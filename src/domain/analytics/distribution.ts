import type { TrackerEntry } from "@/domain/entry";
import type { TimeRange } from "@/domain/common";
import type { Tracker } from "@/domain/tracker";
import {
  entriesForTracker,
  getNumericEntryValue,
  getTrackerField,
} from "@/domain/analytics/samples";

export function buildDistribution(
  tracker: Tracker,
  entries: TrackerEntry[],
  range: TimeRange,
  fieldId?: string,
  now = new Date(),
): Array<{ label: string; value: number }> {
  const field = getTrackerField(tracker, fieldId);
  const values = entriesForTracker(tracker.id, entries, range, now)
    .map((entry) => getNumericEntryValue(tracker, entry, fieldId))
    .filter((value): value is number => value !== null);

  if (!values.length) {
    return [];
  }
  if (field?.type === "rating" && field.min !== undefined && field.max) {
    return Array.from(
      { length: field.max - field.min + 1 },
      (_, index) => field.min! + index,
    ).map((score) => ({
      label: `${score}`,
      value: values.filter((value) => Math.round(value) === score).length,
    }));
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return [{ label: `${Math.round(min * 10) / 10}`, value: values.length }];
  }
  const bucketCount = Math.min(
    7,
    Math.max(4, Math.round(Math.sqrt(values.length))),
  );
  const bucketSize = (max - min) / bucketCount;
  return Array.from({ length: bucketCount }, (_, index) => {
    const start = min + index * bucketSize;
    const end = index === bucketCount - 1 ? max + 0.001 : start + bucketSize;
    return {
      label: `${Math.round(start)}–${Math.round(end)}`,
      value: values.filter((value) => value >= start && value < end).length,
    };
  });
}
