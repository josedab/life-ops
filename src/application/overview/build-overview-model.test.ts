import { describe, expect, it } from "vitest";

import { buildOverviewModel } from "@/application/overview/build-overview-model";
import { makeEntry, makeState, makeTracker } from "@/test/fixtures";

describe("buildOverviewModel", () => {
  it("discovers subjective trackers by capability rather than seed IDs", () => {
    const subjective = makeTracker({
      id: "custom-wellbeing",
      name: "Daily energy",
      category: "Wellbeing",
      kind: "rating",
      fields: [
        {
          id: "score",
          label: "Score",
          type: "rating",
          min: 1,
          max: 10,
          required: true,
        },
      ],
      primaryFieldId: "score",
      goal: undefined,
    });
    const state = makeState({
      trackers: [makeTracker(), subjective],
      entries: [
        makeEntry(),
        makeEntry({
          id: "energy",
          trackerId: subjective.id,
          values: { score: 8 },
        }),
      ],
    });

    const model = buildOverviewModel(
      state,
      "all",
      new Date("2026-07-20T18:00:00.000Z"),
    );

    expect(model.summary.subjectiveLabel).toBe("Daily energy");
    expect(model.summary.subjectiveAverage).toBe(8);
    expect(model.trackers).toHaveLength(2);
  });

  it("aligns all-time rhythm values by date rather than array position", () => {
    const later = makeTracker({ id: "later", name: "Later tracker" });
    const state = makeState({
      trackers: [makeTracker(), later],
      entries: [
        makeEntry({
          id: "early",
          localDate: "2026-07-01",
          occurredAt: "2026-07-01T12:00:00.000Z",
          values: { minutes: 60 },
        }),
        makeEntry({
          id: "late",
          trackerId: "later",
          localDate: "2026-07-20",
          occurredAt: "2026-07-20T12:00:00.000Z",
          values: { minutes: 60 },
        }),
      ],
    });
    const model = buildOverviewModel(
      state,
      "all",
      new Date("2026-07-20T18:00:00.000Z"),
    );
    expect(model.rhythmSeries[0].date).toBe("2026-07-01");
    expect(model.rhythmSeries.at(-1)?.date).toBe("2026-07-20");
    expect(model.rhythmSeries[0].value).toBeGreaterThan(0);
    expect(model.rhythmSeries.at(-1)?.value).toBeGreaterThan(0);
  });
});
