import { describe, expect, it } from "vitest";

import {
  createStateFromStarterBundle,
  STARTER_BUNDLES,
} from "@/lib/starter-bundles";
import {
  buildStarterWidgets,
  buildTrackerDraft,
} from "@/lib/tracker-templates";

describe("tracker templates", () => {
  it.each([
    "habit",
    "quantity",
    "duration",
    "rating",
    "checklist",
    "journal",
  ] as const)("builds a valid %s tracker and widget set", (template) => {
    const draft = buildTrackerDraft({
      template,
      name: "Test",
      description: "Test tracker",
      category: "Personal",
      color: "#315cdd",
      unit: "items",
      checklistItems: ["One", "Two"],
      ratingMax: 5,
    });
    expect(draft.fields.length).toBeGreaterThan(0);
    expect(draft.primaryFieldId).toBeTruthy();
    expect(buildStarterWidgets("tracker", template).length).toBeGreaterThan(1);
  });

  it("materializes every starter bundle into a complete workspace", () => {
    for (const bundle of STARTER_BUNDLES) {
      let index = 0;
      const state = createStateFromStarterBundle({
        bundleId: bundle.id,
        now: new Date("2026-07-25T12:00:00.000Z"),
        idFactory: (prefix) => `${prefix}-${index++}`,
        locale: "en",
        timezone: "UTC",
      });
      expect(state.preferences.onboarding).toBe("complete");
      expect(state.trackers).toHaveLength(bundle.trackers.length);
      expect(state.dashboards).toHaveLength(bundle.trackers.length);
    }
  });
});
