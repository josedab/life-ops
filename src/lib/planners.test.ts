import { describe, expect, it } from "vitest";

import {
  generateDashboardLocally,
  materializeDashboardPlan,
  validateGeneratedPlanReferences,
} from "@/lib/dashboard-generator";
import { generateTrackerLocally } from "@/lib/tracker-designer";
import { planWidgetQuery } from "@/lib/widget-query";
import { makeTracker } from "@/test/fixtures";

describe("local planners", () => {
  const trackers = [
    makeTracker(),
    makeTracker({
      id: "mood",
      name: "Mood",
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
    }),
  ];

  it("generates a validated dashboard with requested range", () => {
    const plan = generateDashboardLocally(
      "Compare focus and mood over 90 days",
      trackers,
    );
    expect(plan.defaultRange).toBe("90d");
    expect(
      plan.widgets.some((widget) => widget.type === "correlation"),
    ).toBe(true);
    expect(
      materializeDashboardPlan(plan).widgets.every(
        (widget) => widget.schemaVersion === 2,
      ),
    ).toBe(true);
  });

  it("drops hallucinated references", () => {
    const plan = generateDashboardLocally("Focus dashboard", trackers);
    const invalid = {
      ...plan,
      widgets: plan.widgets.map((widget) => ({
        ...widget,
        trackerId: "missing",
      })),
    };
    expect(validateGeneratedPlanReferences(invalid, trackers).widgets).toEqual(
      [],
    );
  });

  it("designs lower-is-better symptom trackers", () => {
    const plan = generateTrackerLocally("Track migraine severity");
    expect(plan.draft.goal?.direction).toBe("at_most");
  });

  it.each([
    ["Track sleep hours", "quantity", "Sleep"],
    ["Track a cleaning checklist", "checklist", "Cleaning"],
    ["Keep a gratitude journal", "journal", "Gratitude"],
    ["Track meditation minutes", "duration", "Meditation"],
    ["Track water cups", "quantity", "Water"],
    ["Track a daily walk", "habit", "New habit"],
  ] as const)("designs %s as %s", (prompt, template, name) => {
    const plan = generateTrackerLocally(prompt);
    expect(plan.template).toBe(template);
    expect(plan.draft.name).toBe(name);
  });

  it("parses constrained widget language", () => {
    const plan = planWidgetQuery(
      "Compare focus with mood over 90 days",
      trackers,
    );
    expect(plan.widget).toMatchObject({
      type: "correlation",
      range: "90d",
      trackerId: "tracker-a",
      secondaryTrackerId: "mood",
    });
  });

  it.each([
    ["weekly focus", "7d"],
    ["annual focus", "year"],
    ["all time focus", "all"],
    ["monthly focus", "30d"],
  ] as const)("infers %s as %s", (prompt, range) => {
    expect(generateDashboardLocally(prompt, trackers).defaultRange).toBe(
      range,
    );
  });

  it.each([
    ["Focus consistency heatmap", "heatmap"],
    ["Current focus stat", "stat"],
    ["Focus goal progress", "progress"],
    ["Focus distribution", "distribution"],
    ["Focus streak", "streak"],
    ["Focus totals bar", "bars"],
    ["Focus trend", "trend"],
  ] as const)("maps %s to a %s widget", (prompt, type) => {
    expect(planWidgetQuery(prompt, trackers).widget.type).toBe(type);
  });
});
