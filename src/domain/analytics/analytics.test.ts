import { describe, expect, it } from "vitest";

import {
  buildCorrelation,
  buildDailySeries,
  buildDistribution,
  detectDataQualityIssues,
  evaluateGoal,
  getPersonalBaseline,
  getRangeWindow,
  getTrackerStats,
  plannedEntriesForTracker,
  selectInsightCandidates,
} from "@/domain/analytics";
import { makeEntry, makeTracker, NOW } from "@/test/fixtures";

function entries(
  values: number[],
  trackerId = "tracker-a",
  fieldId = "minutes",
) {
  return values.map((value, index) =>
    makeEntry({
      id: `entry-${index}`,
      trackerId,
      occurredAt: `2026-07-${String(index + 1).padStart(2, "0")}T12:00:00.000Z`,
      localDate: `2026-07-${String(index + 1).padStart(2, "0")}`,
      values: { [fieldId]: value },
    }),
  );
}

describe("goal evaluation", () => {
  it("supports at least, at most, and between semantics", () => {
    expect(
      evaluateGoal(
        { type: "target", target: 5, period: "day", direction: "at_least" },
        6,
      ).status,
    ).toBe("met");
    expect(
      evaluateGoal(
        { type: "target", target: 2, period: "day", direction: "at_most" },
        3,
      ),
    ).toMatchObject({ status: "missed", betterWhen: "lower" });
    expect(
      evaluateGoal(
        {
          type: "range",
          target: 7,
          max: 9,
          period: "day",
          direction: "between",
        },
        8,
      ).status,
    ).toBe("met");
    expect(
      evaluateGoal(
        { type: "target", target: 2, period: "day", direction: "at_most" },
        0,
      ).attainmentRatio,
    ).toBe(1);
    expect(
      evaluateGoal(
        {
          type: "range",
          target: 7,
          max: 9,
          period: "day",
          direction: "between",
        },
        5,
      ).status,
    ).toBe("missed");
    expect(
      evaluateGoal(
        {
          type: "range",
          target: 7,
          max: 9,
          period: "day",
          direction: "between",
        },
        12,
      ).status,
    ).toBe("missed");
  });

  it("returns an unknown goal result without data", () => {
    expect(
      evaluateGoal(
        { type: "target", target: 5, period: "day", direction: "at_least" },
        null,
      ),
    ).toMatchObject({ status: "unknown", hasData: false });
  });
});

describe("daily series and tracker stats", () => {
  it("returns an empty all-time series for an empty tracker", () => {
    expect(buildDailySeries(makeTracker(), [], "all", undefined, undefined, NOW)).toEqual(
      [],
    );
  });

  it("distinguishes coverage from goal attainment", () => {
    const tracker = makeTracker();
    const stats = getTrackerStats(
      tracker,
      entries([60, 30, 90]),
      "all",
      "minutes",
      "sum",
      new Date("2026-07-03T18:00:00.000Z"),
    );
    expect(stats.coverageRate).toBe(100);
    expect(stats.attainmentRate).toBe(50);
    expect(stats.completionRate).toBe(stats.attainmentRate);
  });

  it("uses time windows instead of entry index for trend", () => {
    const stats = getTrackerStats(
      makeTracker({ goal: undefined }),
      entries([10, 10, 10, 20, 20, 20]),
      "all",
      "minutes",
      "sum",
      new Date("2026-07-06T18:00:00.000Z"),
    );
    expect(stats.trendPercent).toBe(100);
  });

  it("ignores deleted and planned entries in analytics", () => {
    const tracker = makeTracker();
    const values = [
      makeEntry(),
      makeEntry({ id: "deleted", deletedAt: "2026-07-21T00:00:00.000Z" }),
      makeEntry({ id: "planned", status: "planned" }),
    ];
    const stats = getTrackerStats(
      tracker,
      values,
      "all",
      undefined,
      undefined,
      new Date("2026-07-21T00:00:00.000Z"),
    );
    expect(stats.total).toBe(60);
    expect(
      plannedEntriesForTracker(
        tracker.id,
        values,
        "2026-07-01",
      ).map((entry) => entry.id),
    ).toEqual(["planned"]);
  });

  it("evaluates lower-is-better goals in tracker stats", () => {
    const tracker = makeTracker({
      goal: {
        type: "target",
        target: 2,
        period: "day",
        direction: "at_most",
      },
    });
    const stats = getTrackerStats(
      tracker,
      entries([1, 3, 2]),
      "all",
      undefined,
      "sum",
      new Date("2026-07-04T12:00:00.000Z"),
    );
    expect(stats.attainmentRate).toBeCloseTo(66.67, 1);
  });

  it("computes a rolling median and IQR baseline", () => {
    const baseline = getPersonalBaseline(
      makeTracker(),
      entries(Array.from({ length: 20 }, (_, index) => index + 1)),
      "minutes",
      "2026-07-21",
      20,
    );
    expect(baseline).toMatchObject({ median: 10.5, sampleSize: 20 });
    expect(baseline!.q1).toBeLessThan(baseline!.q3);
  });

  it("builds distributions and bounded range windows", () => {
    const tracker = makeTracker({
      kind: "rating",
      fields: [
        {
          id: "minutes",
          label: "Score",
          type: "rating",
          min: 1,
          max: 5,
          required: true,
        },
      ],
    });
    expect(
      buildDistribution(
        tracker,
        entries([1, 2, 2, 5]),
        "all",
        "minutes",
        new Date("2026-07-04T12:00:00.000Z"),
      ),
    ).toEqual([
      { label: "1", value: 1 },
      { label: "2", value: 2 },
      { label: "3", value: 0 },
      { label: "4", value: 0 },
      { label: "5", value: 1 },
    ]);
    expect(getRangeWindow("all", NOW)).toBeNull();
    expect(getRangeWindow("7d", NOW)).toMatchObject({
      end: "2026-07-25",
    });
    expect(
      buildDistribution(
        makeTracker(),
        entries([10, 10, 10]),
        "all",
        "minutes",
        new Date("2026-07-03T12:00:00.000Z"),
      ),
    ).toEqual([{ label: "10", value: 3 }]);
    expect(
      buildDistribution(
        makeTracker(),
        entries([1, 10, 20, 30, 40, 50]),
        "all",
        "minutes",
        new Date("2026-07-06T12:00:00.000Z"),
      ).length,
    ).toBeGreaterThanOrEqual(4);
  });
});

describe("correlation", () => {
  it("includes meaningful zeroes and gates sparse evidence", () => {
    const habit = makeTracker({
      id: "habit",
      kind: "habit",
      fields: [
        { id: "done", label: "Done", type: "boolean", required: true },
      ],
      primaryFieldId: "done",
      goal: undefined,
    });
    const mood = makeTracker({
      id: "mood",
      kind: "rating",
      fields: [
        {
          id: "score",
          label: "Mood",
          type: "rating",
          min: 1,
          max: 10,
          required: true,
        },
      ],
      primaryFieldId: "score",
      goal: undefined,
    });
    const habitEntries = [0, 1, 0, 1, 0].map((value, index) =>
      makeEntry({
        id: `h-${index}`,
        trackerId: "habit",
        localDate: `2026-07-0${index + 1}`,
        occurredAt: `2026-07-0${index + 1}T12:00:00.000Z`,
        values: { done: Boolean(value) },
      }),
    );
    const moodEntries = [2, 8, 3, 9, 2].map((value, index) =>
      makeEntry({
        id: `m-${index}`,
        trackerId: "mood",
        localDate: `2026-07-0${index + 1}`,
        occurredAt: `2026-07-0${index + 1}T13:00:00.000Z`,
        values: { score: value },
      }),
    );
    const result = buildCorrelation(
      habit,
      mood,
      [...habitEntries, ...moodEntries],
      "all",
      "done",
      "score",
      new Date("2026-07-05T18:00:00.000Z"),
    );
    expect(result.sampleSize).toBe(5);
    expect(result.coefficient).toBeNull();
    expect(result.suppressionReason).toBe("insufficient_overlap");
  });

  it("computes a perfect relationship when evidence is sufficient", () => {
    const second = makeTracker({ id: "tracker-b" });
    const firstEntries = entries(
      Array.from({ length: 14 }, (_, index) => index + 1),
    );
    const secondEntries = entries(
      Array.from({ length: 14 }, (_, index) => (index + 1) * 2),
      "tracker-b",
    );
    const result = buildCorrelation(
      makeTracker(),
      second,
      [...firstEntries, ...secondEntries],
      "all",
      undefined,
      undefined,
      new Date("2026-07-14T18:00:00.000Z"),
    );
    expect(result.coefficient).toBe(1);
    expect(result.sampleSize).toBe(14);
  });

  it("selects generic insight candidates without seed IDs", () => {
    const second = makeTracker({
      id: "custom-rating",
      name: "Subjective energy",
      kind: "rating",
    });
    const candidates = selectInsightCandidates(
      [makeTracker(), second],
      [
        ...entries(Array.from({ length: 14 }, (_, index) => index + 1)),
        ...entries(
          Array.from({ length: 14 }, (_, index) => (index + 1) * 2),
          "custom-rating",
        ),
      ],
      "all",
      new Date("2026-07-14T12:00:00.000Z"),
    );
    expect(candidates[0].primary.id).not.toBe("");
    expect(candidates[0].correlation.coefficient).toBe(1);
  });
});

describe("data quality", () => {
  it("reports duplicate, range, and future issues", () => {
    const tracker = makeTracker({
      fields: [
        {
          id: "minutes",
          label: "Minutes",
          type: "duration",
          min: 0,
          max: 120,
          required: true,
        },
      ],
    });
    const duplicate = makeEntry({
      id: "entry-b",
      values: { minutes: 200 },
    });
    const issues = detectDataQualityIssues(
      [tracker],
      [
        makeEntry({ values: { minutes: 200 } }),
        duplicate,
        makeEntry({
          id: "future",
          occurredAt: "2027-01-01T12:00:00.000Z",
          localDate: "2027-01-01",
        }),
      ],
      NOW,
    );
    expect(issues.map((issue) => issue.kind)).toEqual(
      expect.arrayContaining(["duplicate", "outside_field_range", "future_logged"]),
    );
  });
});
