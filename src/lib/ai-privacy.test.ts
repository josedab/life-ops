import { describe, expect, it } from "vitest";

import { filterAIEligibleTrackers } from "@/lib/ai-privacy";
import { makeTracker } from "@/test/fixtures";

describe("AI privacy filtering", () => {
  it("removes archived and explicitly excluded trackers", () => {
    expect(
      filterAIEligibleTrackers([
        makeTracker(),
        makeTracker({ id: "excluded", excludeFromAI: true }),
        makeTracker({ id: "archived", archived: true }),
      ]).map((tracker) => tracker.id),
    ).toEqual(["tracker-a"]);
  });
});
