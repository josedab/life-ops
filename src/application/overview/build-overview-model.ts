import type { AppState, TimeRange, Tracker } from "@/domain";
import {
  buildDailySeries,
  entriesInRange,
  evaluateGoal,
  getTrackerField,
  getTrackerStats,
  selectInsightCandidates,
} from "@/domain/analytics";
import { clamp } from "@/lib/utils";

export type OverviewSummary = {
  consistency: number;
  longestCurrentStreak: number;
  timeMinutes: number;
  subjectiveAverage: number;
  subjectiveLabel: string;
  signalCount: number;
};

export type OverviewModel = {
  trackers: Tracker[];
  summary: OverviewSummary;
  rhythmSeries: Array<{ date: string; label: string; value: number }>;
  insightCandidates: ReturnType<typeof selectInsightCandidates>;
};

function buildRhythmSeries(
  trackers: Tracker[],
  state: AppState,
  range: TimeRange,
  now: Date,
) {
  if (!trackers.length) {
    return [];
  }
  const allSeries = trackers.map((tracker) => ({
    tracker,
    series: buildDailySeries(
      tracker,
      state.entries,
      range,
      tracker.primaryFieldId,
      undefined,
      now,
    ),
  }));
  const seriesByTracker = allSeries.map(({ tracker, series }) => ({
    tracker,
    points: new Map(series.map((point) => [point.date, point])),
  }));
  const dates = [
    ...new Set(allSeries.flatMap(({ series }) => series.map((point) => point.date))),
  ].toSorted();
  return dates.map((date) => {
    const available = seriesByTracker.flatMap(({ tracker, points }) => {
      const sample = points.get(date);
      if (!sample?.hasData) {
        return [];
      }
      const field = getTrackerField(tracker);
      if (tracker.goal && tracker.goal.type !== "frequency") {
        return [
          (evaluateGoal(tracker.goal, sample.value).attainmentRatio ?? 0) * 100
        ];
      }
      if (tracker.kind === "rating") {
        return [clamp((sample.value / (field?.max ?? 10)) * 100, 0, 100)];
      }
      if (tracker.kind === "habit" || tracker.kind === "checklist") {
        return [clamp(sample.value, 0, 100)];
      }
      const series = allSeries.find(
        (candidate) => candidate.tracker.id === tracker.id,
      )!.series;
      const target =
        tracker.goal?.type === "target"
          ? tracker.goal.target
          : Math.max(...series.map((item) => item.value), 1) * 0.75;
      return [clamp((sample.value / Math.max(target, 1)) * 100, 0, 100)];
    });
    const label =
      allSeries
        .flatMap(({ series }) => series)
        .find((point) => point.date === date)?.label ?? date;
    return {
      date,
      label,
      value: available.length
        ? available.reduce((sum, value) => sum + value, 0) / available.length
        : 0,
    };
  });
}

export function buildOverviewModel(
  state: AppState,
  range: TimeRange,
  now = new Date(),
): OverviewModel {
  const trackers = state.trackers.filter((tracker) => !tracker.archived);
  const stats = trackers.map((tracker) =>
    getTrackerStats(
      tracker,
      state.entries,
      range,
      undefined,
      undefined,
      now,
      state.annotations,
      state.preferences.weekStartsOn,
    ),
  );
  const subjectiveTracker = trackers
    .filter(
      (tracker) =>
        tracker.kind === "rating" ||
        /mood|energy|focus|stress|wellbeing/i.test(
          `${tracker.name} ${tracker.category}`,
        ),
    )
    .toSorted(
      (a, b) =>
        (b.kind === "rating" ? 100 : 0) +
        getTrackerStats(b, state.entries, range, undefined, undefined, now)
          .coverageRate -
        ((a.kind === "rating" ? 100 : 0) +
          getTrackerStats(a, state.entries, range, undefined, undefined, now)
            .coverageRate),
    )[0];
  const subjectiveAverage = subjectiveTracker
    ? getTrackerStats(
        subjectiveTracker,
        state.entries,
        range,
        subjectiveTracker.primaryFieldId,
        "average",
        now,
      ).average
    : 0;

  return {
    trackers,
    summary: {
      consistency: stats.length
        ? stats.reduce((sum, item) => sum + item.completionRate, 0) /
          stats.length
        : 0,
      longestCurrentStreak: stats.reduce(
        (best, item) => Math.max(best, item.currentStreak),
        0,
      ),
      timeMinutes: trackers
        .filter(
          (tracker) =>
            getTrackerField(tracker, tracker.primaryFieldId)?.type ===
            "duration",
        )
        .reduce(
          (sum, tracker) =>
            sum +
            getTrackerStats(
              tracker,
              state.entries,
              range,
              tracker.primaryFieldId,
              "sum",
              now,
            ).total,
          0,
        ),
      subjectiveAverage,
      subjectiveLabel: subjectiveTracker?.name ?? "Subjective baseline",
      signalCount: entriesInRange(state.entries, range, now).length,
    },
    rhythmSeries: buildRhythmSeries(
      trackers.slice(0, 6),
      state,
      range,
      now,
    ),
    insightCandidates: selectInsightCandidates(
      trackers,
      state.entries,
      range === "7d" ? "90d" : range,
      now,
    ),
  };
}
