import type { TimeRange } from "@/domain/common";
import type { TrackerEntry } from "@/domain/entry";
import type { Tracker } from "@/domain/tracker";
import {
  buildCorrelation,
  type CorrelationResult,
} from "@/domain/analytics/correlation";
import { getTrackerStats } from "@/domain/analytics/tracker-stats";

export type InsightCandidate = {
  primary: Tracker;
  secondary: Tracker;
  correlation: CorrelationResult;
};

function trackerCapabilityScore(
  tracker: Tracker,
  entries: TrackerEntry[],
  range: TimeRange,
  now: Date,
): number {
  if (tracker.kind === "journal" || tracker.archived) {
    return -1;
  }
  const stats = getTrackerStats(tracker, entries, range, undefined, undefined, now);
  const semanticBoost =
    tracker.kind === "rating" ||
    /mood|energy|focus|pain|stress|wellbeing/i.test(
      `${tracker.name} ${tracker.category}`,
    )
      ? 25
      : 0;
  return stats.coverageRate + semanticBoost;
}

export function selectInsightCandidates(
  trackers: Tracker[],
  entries: TrackerEntry[],
  range: TimeRange,
  now = new Date(),
  limit = 2,
): InsightCandidate[] {
  const eligible = trackers
    .filter((tracker) => !tracker.archived && tracker.kind !== "journal")
    .toSorted(
      (a, b) =>
        trackerCapabilityScore(b, entries, range, now) -
        trackerCapabilityScore(a, entries, range, now),
    )
    .slice(0, 8);
  const candidates: InsightCandidate[] = [];
  for (let first = 0; first < eligible.length; first += 1) {
    for (let second = first + 1; second < eligible.length; second += 1) {
      const primary = eligible[first];
      const secondary = eligible[second];
      const lagZero = buildCorrelation(
        primary,
        secondary,
        entries,
        range,
        primary.primaryFieldId,
        secondary.primaryFieldId,
        now,
      );
      const lagOne = buildCorrelation(
        primary,
        secondary,
        entries,
        range,
        primary.primaryFieldId,
        secondary.primaryFieldId,
        now,
        { lagDays: 1 },
      );
      const correlation =
        Math.abs(lagOne.coefficient ?? 0) > Math.abs(lagZero.coefficient ?? 0)
          ? lagOne
          : lagZero;
      candidates.push({ primary, secondary, correlation });
    }
  }
  return candidates
    .toSorted(
      (a, b) =>
        Math.abs(b.correlation.coefficient ?? 0) -
          Math.abs(a.correlation.coefficient ?? 0) ||
        b.correlation.sampleSize - a.correlation.sampleSize,
    )
    .slice(0, limit);
}
