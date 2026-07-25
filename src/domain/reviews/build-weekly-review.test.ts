import { describe, expect, it } from "vitest";

import {
  buildWeeklyReview,
  weeklyReviewToMarkdown,
} from "@/domain/reviews";
import { makeEntry, makeTracker } from "@/test/fixtures";

describe("weekly review", () => {
  it("builds locally computed metrics and preserves reflection", () => {
    const tracker = makeTracker();
    const entries = Array.from({ length: 8 }, (_, index) =>
      makeEntry({
        id: `entry-${index}`,
        occurredAt: `2026-07-${String(13 + index).padStart(2, "0")}T12:00:00.000Z`,
        localDate: `2026-07-${String(13 + index).padStart(2, "0")}`,
        values: { minutes: 30 + index * 5 },
      }),
    );
    const first = buildWeeklyReview({
      trackers: [tracker],
      entries,
      annotations: [],
      weekStartsOn: 1,
      now: new Date("2026-07-20T12:00:00.000Z"),
    });
    const saved = {
      ...first,
      reflection: "Mornings were easier.",
      nextIntention: "Start before email.",
    };
    const rebuilt = buildWeeklyReview({
      trackers: [tracker],
      entries,
      annotations: [],
      existing: saved,
      weekStartsOn: 1,
      now: new Date("2026-07-20T13:00:00.000Z"),
    });
    expect(rebuilt.reflection).toBe("Mornings were easier.");
    expect(rebuilt.metrics[0].trackerName).toBe("Focus");
    expect(weeklyReviewToMarkdown(rebuilt)).toContain("Mornings were easier");
  });

  it("handles a week with no data neutrally", () => {
    const review = buildWeeklyReview({
      trackers: [makeTracker()],
      entries: [],
      annotations: [],
      weekStartsOn: 1,
      now: new Date("2026-07-20T12:00:00.000Z"),
    });
    expect(review.metrics).toEqual([]);
  });
});
