import { differenceInCalendarDays } from "date-fns";

import type { TrackerEntry } from "@/domain/entry";
import type { Tracker } from "@/domain/tracker";
import { dateFromKey } from "@/domain/analytics/range";

export type DataQualityIssue = {
  kind: "duplicate" | "outside_field_range" | "future_logged" | "stale";
  trackerId: string;
  entryIds: string[];
  message: string;
};

export function detectDataQualityIssues(
  trackers: Tracker[],
  entries: TrackerEntry[],
  now = new Date(),
): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  const bySignature = new Map<string, TrackerEntry[]>();
  for (const entry of entries.filter((candidate) => !candidate.deletedAt)) {
    const signature =
      entry.source.externalId && entry.source.provider
        ? `${entry.source.provider}:${entry.source.externalId}`
        : `${entry.trackerId}:${entry.occurredAt}:${JSON.stringify(entry.values)}`;
    bySignature.set(signature, [...(bySignature.get(signature) ?? []), entry]);
    if (entry.status === "logged" && new Date(entry.occurredAt) > now) {
      issues.push({
        kind: "future_logged",
        trackerId: entry.trackerId,
        entryIds: [entry.id],
        message: "A logged entry occurs in the future.",
      });
    }
    const tracker = trackers.find(
      (candidate) => candidate.id === entry.trackerId,
    );
    if (!tracker) {
      continue;
    }
    for (const field of tracker.fields) {
      const value = entry.values[field.id];
      if (
        typeof value === "number" &&
        ((field.min !== undefined && value < field.min) ||
          (field.max !== undefined && value > field.max))
      ) {
        issues.push({
          kind: "outside_field_range",
          trackerId: tracker.id,
          entryIds: [entry.id],
          message: `${field.label} is outside its configured range.`,
        });
      }
    }
  }
  for (const duplicates of bySignature.values()) {
    if (duplicates.length > 1) {
      issues.push({
        kind: "duplicate",
        trackerId: duplicates[0].trackerId,
        entryIds: duplicates.map((entry) => entry.id),
        message: "Potential duplicate entries were found.",
      });
    }
  }
  for (const tracker of trackers.filter((candidate) => !candidate.archived)) {
    const latest = entries
      .filter(
        (entry) =>
          !entry.deletedAt &&
          entry.status === "logged" &&
          entry.trackerId === tracker.id,
      )
      .toSorted((a, b) => b.localDate.localeCompare(a.localDate))[0];
    if (
      latest &&
      differenceInCalendarDays(now, dateFromKey(latest.localDate)) >
        (tracker.cadence === "daily" ? 7 : 21)
    ) {
      issues.push({
        kind: "stale",
        trackerId: tracker.id,
        entryIds: [],
        message: "This tracker has not received a recent signal.",
      });
    }
  }
  return issues;
}
