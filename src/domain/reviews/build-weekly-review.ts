import {
  endOfWeek,
  format,
  startOfWeek,
  subWeeks,
} from "date-fns";

import type {
  Annotation,
  Tracker,
  TrackerEntry,
  WeeklyReview,
  WeeklyReviewInsight,
  WeeklyReviewMetric,
} from "@/domain";
import {
  aggregateValues,
  detectDataQualityIssues,
  entriesInWindow,
  evaluateGoal,
  getNumericEntryValue,
  getTrackerField,
  selectInsightCandidates,
  type DateWindow,
} from "@/domain/analytics";

type WeeklyReviewInput = {
  trackers: Tracker[];
  entries: TrackerEntry[];
  annotations: Annotation[];
  existing?: WeeklyReview;
  weekStartsOn: 0 | 1;
  now?: Date;
  idFactory?: (weekStart: string) => string;
};

function getWeekWindow(now: Date, weekStartsOn: 0 | 1): DateWindow {
  return {
    start: format(startOfWeek(now, { weekStartsOn }), "yyyy-MM-dd"),
    end: format(endOfWeek(now, { weekStartsOn }), "yyyy-MM-dd"),
  };
}

function trackerPeriodValue(
  tracker: Tracker,
  entries: TrackerEntry[],
  window: DateWindow,
): {
  value: number;
  sampleSize: number;
  activeDays: number;
  adherencePercent: number | null;
} {
  const periodEntries = entriesInWindow(
    entries.filter((entry) => entry.trackerId === tracker.id),
    window,
  );
  const values = periodEntries
    .map((entry) => getNumericEntryValue(tracker, entry))
    .filter((value): value is number => value !== null);
  const days = new Set(periodEntries.map((entry) => entry.localDate));
  const value =
    tracker.kind === "rating"
      ? aggregateValues(values, "average")
      : tracker.kind === "habit" || tracker.kind === "checklist"
        ? days.size
        : aggregateValues(values, "sum");

  if (!tracker.goal) {
    return {
      value,
      sampleSize: values.length,
      activeDays: days.size,
      adherencePercent: null,
    };
  }
  if (tracker.goal.type === "frequency") {
    return {
      value,
      sampleSize: values.length,
      activeDays: days.size,
      adherencePercent: Math.min(
        100,
        (days.size / tracker.goal.target) * 100,
      ),
    };
  }
  const valuesByDay = new Map<string, number[]>();
  for (const entry of periodEntries) {
    const numeric = getNumericEntryValue(tracker, entry);
    if (numeric === null) {
      continue;
    }
    const bucket = valuesByDay.get(entry.localDate) ?? [];
    bucket.push(numeric);
    valuesByDay.set(entry.localDate, bucket);
  }
  const evaluations = [...valuesByDay.values()].map((dayValues) =>
    evaluateGoal(
      tracker.goal!,
      aggregateValues(
        dayValues,
        tracker.kind === "rating" ? "average" : "sum",
      ),
    ),
  );
  return {
    value,
    sampleSize: values.length,
    activeDays: days.size,
    adherencePercent: evaluations.length
      ? (evaluations.filter((evaluation) => evaluation.status === "met")
          .length /
          evaluations.length) *
        100
      : 0,
  };
}

function baselineValue(
  tracker: Tracker,
  entries: TrackerEntry[],
  currentStart: string,
  weekStartsOn: 0 | 1,
): number | null {
  const values = Array.from({ length: 4 }, (_, index) => {
    const date = subWeeks(new Date(`${currentStart}T12:00:00`), index + 1);
    const window = getWeekWindow(date, weekStartsOn);
    return trackerPeriodValue(tracker, entries, window);
  })
    .filter((period) => period.sampleSize > 0)
    .map((period) => period.value);
  return values.length ? aggregateValues(values, "average") : null;
}

function buildMetrics(
  trackers: Tracker[],
  entries: TrackerEntry[],
  window: DateWindow,
  weekStartsOn: 0 | 1,
): WeeklyReviewMetric[] {
  return trackers
    .filter((tracker) => !tracker.archived)
    .map((tracker) => {
      const current = trackerPeriodValue(tracker, entries, window);
      const baseline = baselineValue(
        tracker,
        entries,
        window.start,
        weekStartsOn,
      );
      const changePercent =
        baseline && current.sampleSize
          ? ((current.value - baseline) / Math.abs(baseline)) * 100
          : null;
      const field = getTrackerField(tracker);
      return {
        trackerId: tracker.id,
        trackerName: tracker.name,
        label:
          tracker.kind === "rating"
            ? "Weekly average"
            : tracker.kind === "habit" || tracker.kind === "checklist"
              ? "Active days"
              : "Weekly total",
        current: Math.round(current.value * 10) / 10,
        baseline: baseline === null ? null : Math.round(baseline * 10) / 10,
        changePercent:
          changePercent === null
            ? null
            : Math.round(changePercent * 10) / 10,
        adherencePercent:
          current.adherencePercent === null
            ? null
            : Math.round(current.adherencePercent),
        sampleSize: current.sampleSize,
        direction:
          changePercent === null || Math.abs(changePercent) < 5
            ? "flat"
            : changePercent > 0
              ? "up"
              : "down",
        unit: field?.unit,
      } satisfies WeeklyReviewMetric;
    })
    .filter((metric) => metric.sampleSize > 0);
}

function buildInsights(
  trackers: Tracker[],
  entries: TrackerEntry[],
  metrics: WeeklyReviewMetric[],
  now: Date,
): WeeklyReviewInsight[] {
  const insights: WeeklyReviewInsight[] = [];
  const biggestChange = metrics
    .filter((metric) => metric.changePercent !== null)
    .toSorted(
      (a, b) =>
        Math.abs(b.changePercent ?? 0) - Math.abs(a.changePercent ?? 0),
    )[0];
  if (biggestChange) {
    insights.push({
      kind: "baseline",
      title: `${biggestChange.trackerName} moved ${Math.abs(
        biggestChange.changePercent ?? 0,
      ).toFixed(0)}% versus its four-week baseline`,
      body:
        biggestChange.direction === "up"
          ? "The current week is above the recent personal baseline."
          : "The current week is below the recent personal baseline.",
      trackerIds: [biggestChange.trackerId],
      evidence: `${biggestChange.sampleSize} entries this week`,
      confidence: biggestChange.sampleSize >= 5 ? "medium" : "low",
    });
  }

  const relationship = selectInsightCandidates(
    trackers,
    entries,
    "90d",
    now,
    1,
  )[0];
  if (relationship) {
    const { primary, secondary, correlation } = relationship;
    if (correlation.coefficient !== null) {
      insights.push({
        kind: "correlation",
        title: `${primary.name} and ${secondary.name.toLowerCase()} show a ${
          correlation.coefficient >= 0 ? "positive" : "negative"
        } relationship`,
        body: correlation.lagDays
          ? `The stronger pairing places ${secondary.name.toLowerCase()} one day after ${primary.name.toLowerCase()}.`
          : "The stronger pairing is on the same day.",
        trackerIds: [primary.id, secondary.id],
        evidence: `n=${correlation.sampleSize}, r=${correlation.coefficient.toFixed(2)}${
          correlation.confidenceInterval
            ? `, 95% interval ${correlation.confidenceInterval[0].toFixed(2)} to ${correlation.confidenceInterval[1].toFixed(2)}`
            : ""
        }`,
        confidence:
          correlation.confidenceInterval &&
          correlation.confidenceInterval[0] * correlation.confidenceInterval[1] >
            0
            ? "medium"
            : "low",
      });
    } else {
      insights.push({
        kind: "correlation",
        title: "Not enough paired evidence for a relationship yet",
        body:
          correlation.suppressionReason === "constant_series"
            ? "The strongest candidate does not vary enough to estimate a relationship."
            : `${Math.max(0, 14 - correlation.sampleSize)} more paired days are needed.`,
        trackerIds: [primary.id, secondary.id],
        evidence: `${correlation.sampleSize} paired days`,
        confidence: "low",
      });
    }
  }

  const quality = detectDataQualityIssues(trackers, entries, now)[0];
  if (quality) {
    insights.push({
      kind: "data_quality",
      title: "One data-quality issue needs attention",
      body: quality.message,
      trackerIds: [quality.trackerId],
      evidence: `${quality.entryIds.length} affected entries`,
      confidence: "high",
    });
  }
  return insights.slice(0, 3);
}

export function buildWeeklyReview(input: WeeklyReviewInput): WeeklyReview {
  const now = input.now ?? new Date();
  const window = getWeekWindow(now, input.weekStartsOn);
  const timestamp = now.toISOString();
  const metrics = buildMetrics(
    input.trackers,
    input.entries,
    window,
    input.weekStartsOn,
  );
  const insights = buildInsights(input.trackers, input.entries, metrics, now);
  return weeklyReviewFromValues({
    id:
      input.existing?.id ??
      input.idFactory?.(window.start) ??
      `review-${window.start}`,
    ownerId: input.existing?.ownerId,
    weekStart: window.start,
    weekEnd: window.end,
    generatedAt: timestamp,
    metrics,
    insights,
    reflection: input.existing?.reflection,
    nextIntention: input.existing?.nextIntention,
    createdAt: input.existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  });
}

function weeklyReviewFromValues(
  values: Omit<WeeklyReview, "schemaVersion">,
): WeeklyReview {
  return {
    schemaVersion: 1,
    ...values,
  };
}

export function weeklyReviewToMarkdown(review: WeeklyReview): string {
  const lines = [
    `# LifeOps weekly review — ${review.weekStart} to ${review.weekEnd}`,
    "",
    "## Signals",
    "",
    ...review.metrics.flatMap((metric) => [
      `- **${metric.trackerName}:** ${metric.current}${
        metric.unit ? ` ${metric.unit}` : ""
      }${
        metric.changePercent === null
          ? ""
          : ` (${metric.changePercent > 0 ? "+" : ""}${metric.changePercent}% vs baseline)`
      }`,
    ]),
    "",
    "## Patterns",
    "",
    ...review.insights.flatMap((insight) => [
      `### ${insight.title}`,
      insight.body,
      "",
      `_Evidence: ${insight.evidence}. This is observational, not causal._`,
      "",
    ]),
    "## Reflection",
    "",
    review.reflection || "_No reflection recorded._",
    "",
    "## Next intention",
    "",
    review.nextIntention || "_No intention recorded._",
    "",
  ];
  return lines.join("\n");
}
