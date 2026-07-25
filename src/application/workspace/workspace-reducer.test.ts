import { describe, expect, it } from "vitest";

import { workspaceReducer } from "@/application/workspace/workspace-reducer";
import {
  makeDashboard,
  makeEntry,
  makeState,
  makeTracker,
} from "@/test/fixtures";

describe("workspaceReducer", () => {
  it("updates one tracker without changing unrelated identities", () => {
    const second = makeTracker({ id: "tracker-b", name: "Sleep" });
    const state = makeState({ trackers: [makeTracker(), second] });

    const next = workspaceReducer(state, {
      type: "tracker/update",
      trackerId: "tracker-a",
      patch: { name: "Deep focus", id: "malicious-id" },
      updatedAt: "2026-07-25T12:00:00.000Z",
    });

    expect(next.trackers[0].id).toBe("tracker-a");
    expect(next.trackers[0].name).toBe("Deep focus");
    expect(next.trackers[1]).toBe(second);
  });

  it("soft deletes and restores entries without changing identity", () => {
    const state = makeState();
    const deleted = workspaceReducer(state, {
      type: "entry/soft-delete",
      entryId: "entry-a",
      deletedAt: "2026-07-25T12:00:00.000Z",
    });
    expect(deleted.entries[0].deletedAt).toBeDefined();

    const restored = workspaceReducer(deleted, {
      type: "entry/restore",
      entryId: "entry-a",
      updatedAt: "2026-07-25T12:01:00.000Z",
    });
    expect(restored.entries[0].id).toBe("entry-a");
    expect(restored.entries[0].deletedAt).toBeUndefined();
  });

  it("deduplicates imported entries by id", () => {
    const replacement = makeEntry({ values: { minutes: 90 } });
    const next = workspaceReducer(makeState(), {
      type: "entry/import",
      entries: [replacement],
    });
    expect(next.entries).toEqual([replacement]);
  });

  it("handles the remaining workspace commands immutably", () => {
    const timestamp = "2026-07-25T12:00:00.000Z";
    let state = makeState();

    state = workspaceReducer(state, {
      type: "tracker/add",
      tracker: makeTracker({ id: "tracker-b" }),
    });
    state = workspaceReducer(state, {
      type: "entry/add",
      entry: makeEntry({ id: "entry-b" }),
    });
    state = workspaceReducer(state, {
      type: "entry/update",
      entry: makeEntry({ id: "entry-b", values: { minutes: 80 } }),
    });
    state = workspaceReducer(state, {
      type: "dashboard/add",
      dashboard: makeDashboard({ id: "dashboard-b" }),
    });
    state = workspaceReducer(state, {
      type: "dashboard/update",
      dashboardId: "dashboard-b",
      patch: { title: "Updated" },
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "widget/add",
      dashboardId: "dashboard-b",
      widget: {
        ...makeDashboard().widgets[0],
        id: "widget-b",
      },
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "widget/update",
      dashboardId: "dashboard-b",
      widgetId: "widget-b",
      patch: { title: "Updated widget" },
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "widget/layouts",
      dashboardId: "dashboard-b",
      updates: [{ id: "widget-b", layout: { w: 8 } }],
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "widget/remove",
      dashboardId: "dashboard-b",
      widgetId: "widget-b",
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "annotation/add",
      annotation: {
        schemaVersion: 1,
        id: "annotation-a",
        title: "Travel",
        category: "travel",
        startDate: "2026-07-01",
        color: "#315cdd",
        excludeFromBaselines: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });
    state = workspaceReducer(state, {
      type: "annotation/update",
      annotationId: "annotation-a",
      patch: { title: "Trip" },
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "review/upsert",
      review: {
        schemaVersion: 1,
        id: "review-a",
        weekStart: "2026-07-20",
        weekEnd: "2026-07-26",
        generatedAt: timestamp,
        metrics: [],
        insights: [],
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });
    state = workspaceReducer(state, {
      type: "review/upsert",
      review: {
        ...state.weeklyReviews[0],
        reflection: "Useful",
      },
    });
    state = workspaceReducer(state, {
      type: "experiment/add",
      experiment: {
        schemaVersion: 1,
        id: "experiment-a",
        title: "Earlier sleep",
        hypothesis: "Focus improves",
        trackerId: "tracker-a",
        fieldId: "minutes",
        startDate: "2026-07-01",
        endDate: "2026-07-14",
        baselineDays: 14,
        expectedDirection: "increase",
        status: "planned",
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });
    state = workspaceReducer(state, {
      type: "experiment/update",
      experimentId: "experiment-a",
      patch: { status: "running" },
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "slo/add",
      slo: {
        schemaVersion: 1,
        id: "slo-a",
        title: "Reliable focus",
        trackerId: "tracker-a",
        fieldId: "minutes",
        direction: "at_least",
        target: 60,
        period: "week",
        requiredSuccessRate: 80,
        windowPeriods: 8,
        active: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });
    state = workspaceReducer(state, {
      type: "slo/update",
      sloId: "slo-a",
      patch: { active: false },
      updatedAt: timestamp,
    });
    state = workspaceReducer(state, {
      type: "preferences/update",
      patch: { locale: "es" },
    });
    state = workspaceReducer(state, {
      type: "ai-audit/add",
      event: {
        id: "audit-a",
        occurredAt: timestamp,
        capability: "widget_query",
        privacyTier: "local",
        source: "local",
        trackerIds: [],
        sentFields: [],
      },
    });

    expect(state.trackers).toHaveLength(2);
    expect(state.entries.find((entry) => entry.id === "entry-b")?.values).toEqual(
      { minutes: 80 },
    );
    expect(state.dashboards.find((dashboard) => dashboard.id === "dashboard-b"))
      .toMatchObject({ title: "Updated", widgets: [expect.any(Object)] });
    expect(state.annotations[0].title).toBe("Trip");
    expect(state.weeklyReviews[0].reflection).toBe("Useful");
    expect(state.experiments[0].status).toBe("running");
    expect(state.slos[0].active).toBe(false);
    expect(state.preferences.locale).toBe("es");
    expect(state.aiAuditLog[0].id).toBe("audit-a");

    state = workspaceReducer(state, {
      type: "annotation/delete",
      annotationId: "annotation-a",
    });
    state = workspaceReducer(state, { type: "slo/delete", sloId: "slo-a" });
    state = workspaceReducer(state, {
      type: "dashboard/delete",
      dashboardId: "dashboard-b",
    });
    expect(state.annotations).toEqual([]);
    expect(state.slos).toEqual([]);
    expect(state.dashboards.some((dashboard) => dashboard.id === "dashboard-b")).toBe(
      false,
    );
  });
});
