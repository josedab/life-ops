import { subDays } from "date-fns";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AppProvider } from "@/components/app/app-provider";
import { DashboardGridContext } from "@/components/dashboard/dashboard-grid-context";
import { WidgetRenderer } from "@/components/dashboard/widget-renderer";
import { widgetTypeSchema } from "@/lib/domain";
import type {
  AppState,
  DashboardWidget,
  Experiment,
  PersonalSlo,
  Tracker,
  TrackerEntry,
  WidgetType,
} from "@/lib/domain";
import type {
  WorkspaceLoadResult,
  WorkspaceRepository,
} from "@/infrastructure/storage/workspace-repository";
import { makeDashboard, makeEntry, makeState, makeTracker } from "@/test/fixtures";

const ALL_WIDGET_TYPES = widgetTypeSchema.options;

function isoDaysAgo(days: number): string {
  return subDays(new Date(), days).toISOString();
}

function dailyEntries(
  trackerId: string,
  fieldId: string,
  days: number,
  valueAt: (dayIndex: number) => number,
): TrackerEntry[] {
  return Array.from({ length: days }, (_, dayIndex) => {
    const occurredAt = isoDaysAgo(dayIndex);
    return makeEntry({
      id: `${trackerId}-entry-${dayIndex}`,
      trackerId,
      occurredAt,
      localDate: occurredAt.slice(0, 10),
      values: { [fieldId]: valueAt(dayIndex) },
    });
  });
}

const trackerA = makeTracker({
  id: "tracker-a",
  name: "Focus",
  primaryFieldId: "minutes",
});
const trackerB = makeTracker({
  id: "tracker-b",
  name: "Mood",
  kind: "rating",
  primaryFieldId: "score",
  goal: undefined,
  fields: [
    { id: "score", label: "Score", type: "rating", min: 1, max: 5, required: true },
  ],
});
const checklistTracker = makeTracker({
  id: "tracker-checklist",
  name: "Morning routine",
  kind: "checklist",
  primaryFieldId: "tasks",
  goal: undefined,
  fields: [
    {
      id: "tasks",
      label: "Tasks",
      type: "multi_select",
      options: ["Stretch", "Journal"],
      required: true,
    },
  ],
});

const trackers: Tracker[] = [trackerA, trackerB, checklistTracker];
const entries: TrackerEntry[] = [
  ...dailyEntries("tracker-a", "minutes", 40, (day) => 20 + ((day * 7) % 40)),
  ...dailyEntries("tracker-b", "score", 40, (day) => 1 + ((day * 3) % 4)),
  makeEntry({
    id: "checklist-entry",
    trackerId: "tracker-checklist",
    occurredAt: isoDaysAgo(0),
    localDate: isoDaysAgo(0).slice(0, 10),
    values: { tasks: ["Stretch"] },
  }),
];

const dashboard = makeDashboard();

function makeWidget(
  type: WidgetType,
  overrides: Partial<DashboardWidget> = {},
): DashboardWidget {
  return {
    schemaVersion: 2,
    id: `widget-${type}`,
    type,
    title: `Test ${type}`,
    showGoal: true,
    layout: { x: 0, y: 0, w: 6, h: 4 },
    ...overrides,
  };
}

function renderWithGrid(widget: DashboardWidget) {
  return render(
    <DashboardGridContext.Provider
      value={{
        dashboard,
        trackers,
        entries,
        range: "30d",
        editable: false,
      }}
    >
      <WidgetRenderer widget={widget} />
    </DashboardGridContext.Provider>,
  );
}

const WIDGET_OVERRIDES: Partial<Record<WidgetType, Partial<DashboardWidget>>> = {
  stat: { trackerId: trackerA.id, fieldId: trackerA.primaryFieldId },
  streak: { trackerId: trackerA.id },
  trend: { trackerId: trackerA.id },
  bars: { trackerId: trackerA.id },
  heatmap: { trackerId: trackerA.id },
  progress: { trackerId: trackerA.id },
  distribution: { trackerId: trackerA.id },
  checklist: { trackerId: checklistTracker.id },
  insight: { trackerId: trackerA.id, secondaryTrackerId: trackerB.id },
  correlation: {
    trackerId: trackerA.id,
    secondaryTrackerId: trackerB.id,
    fieldId: trackerA.primaryFieldId,
    secondaryFieldId: trackerB.primaryFieldId,
  },
  note: { text: "A note about this section." },
  baseline: { trackerId: trackerA.id },
  day_of_week: { trackerId: trackerA.id },
};

describe("WidgetRenderer", () => {
  it.each(
    ALL_WIDGET_TYPES.filter((type) => type !== "slo" && type !== "experiment"),
  )("renders %s without throwing", (type) => {
    const widget = makeWidget(type, WIDGET_OVERRIDES[type]);
    const { container } = renderWithGrid(widget);
    expect(container.firstChild).toBeTruthy();
  });

  it("falls back to an empty state when stat has no tracker", () => {
    renderWithGrid(makeWidget("stat"));
    expect(
      screen.getByText("Choose a tracker for this statistic."),
    ).toBeInTheDocument();
  });

  it("falls back to an empty state when correlation is missing a second tracker", () => {
    renderWithGrid(makeWidget("correlation", { trackerId: trackerA.id }));
    expect(
      screen.getByText("Choose two trackers for this comparison."),
    ).toBeInTheDocument();
  });

  it("falls back to an empty state when baseline has no tracker", () => {
    renderWithGrid(makeWidget("baseline"));
    expect(
      screen.getByText("Choose a tracker for this baseline."),
    ).toBeInTheDocument();
  });

  it("reports no issues when data quality is clean", () => {
    renderWithGrid(makeWidget("data_quality"));
    expect(
      screen.getByText("No data-quality issues detected in the current data."),
    ).toBeInTheDocument();
  });

  it("surfaces a future-dated entry as a data quality issue", () => {
    const future = new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString();
    render(
      <DashboardGridContext.Provider
        value={{
          dashboard,
          trackers,
          entries: [
            ...entries,
            makeEntry({
              id: "future-entry",
              trackerId: trackerA.id,
              occurredAt: future,
              localDate: future.slice(0, 10),
              values: { minutes: 30 },
            }),
          ],
          range: "30d",
          editable: false,
        }}
      >
        <WidgetRenderer widget={makeWidget("data_quality")} />
      </DashboardGridContext.Provider>,
    );
    expect(
      screen.getByText(/logged entry occurs in the future/i),
    ).toBeInTheDocument();
  });
});

class FakeRepository implements WorkspaceRepository {
  constructor(private readonly state: AppState) {}

  async load(): Promise<WorkspaceLoadResult> {
    return { state: this.state, persistenceBlocked: false };
  }

  async saveMetadata(): Promise<void> {}
  async putEntry(): Promise<void> {}
  async putEntries(): Promise<void> {}
  async replaceWorkspace(): Promise<void> {}
  async clearWorkspace(): Promise<void> {}
  listQuarantines() {
    return [];
  }
  removeQuarantine(): void {}
  async discardUnreadableState(): Promise<void> {}
}

function renderWithApp(widget: DashboardWidget, state: AppState) {
  return render(
    <AppProvider repository={new FakeRepository(state)}>
      <DashboardGridContext.Provider
        value={{
          dashboard,
          trackers: state.trackers,
          entries: state.entries,
          range: "30d",
          editable: false,
        }}
      >
        <WidgetRenderer widget={widget} />
      </DashboardGridContext.Provider>
    </AppProvider>,
  );
}

describe("WidgetRenderer (workspace-backed widgets)", () => {
  it("renders a personal SLO evaluation once the workspace hydrates", async () => {
    const slo: PersonalSlo = {
      schemaVersion: 1,
      id: "slo-a",
      title: "Sleep reliability",
      trackerId: trackerA.id,
      fieldId: trackerA.primaryFieldId,
      direction: "at_least",
      target: 60,
      period: "week",
      requiredSuccessRate: 80,
      windowPeriods: 4,
      active: true,
      createdAt: "2026-01-01T12:00:00.000Z",
      updatedAt: "2026-01-01T12:00:00.000Z",
    };
    const state = makeState({ trackers, entries, slos: [slo] });

    renderWithApp(makeWidget("slo", { trackerId: trackerA.id }), state);

    await waitFor(() => {
      expect(screen.getByText("Sleep reliability")).toBeInTheDocument();
    });
    expect(screen.getByText(/periods met/)).toBeInTheDocument();
  });

  it("falls back to an empty state when no SLO matches the widget", async () => {
    const state = makeState({ trackers, entries, slos: [] });
    renderWithApp(makeWidget("slo"), state);
    await waitFor(() => {
      expect(
        screen.getByText("Create a personal SLO in the Lab to track it here."),
      ).toBeInTheDocument();
    });
  });

  it("renders a pre-registered experiment outcome once the workspace hydrates", async () => {
    const experiment: Experiment = {
      schemaVersion: 1,
      id: "experiment-a",
      title: "Morning walk boost",
      hypothesis: "Morning walks increase focus minutes.",
      trackerId: trackerA.id,
      fieldId: trackerA.primaryFieldId,
      startDate: "2026-06-01",
      endDate: "2026-06-14",
      baselineDays: 14,
      expectedDirection: "increase",
      status: "completed",
      outcome: {
        status: "improved",
        baselineAverage: 40,
        experimentAverage: 55,
        changePercent: 37.5,
        baselineSamples: 14,
        experimentSamples: 14,
        summary: "The observed change moved in the pre-registered direction.",
        evaluatedAt: "2026-06-15T00:00:00.000Z",
      },
      createdAt: "2026-01-01T12:00:00.000Z",
      updatedAt: "2026-01-01T12:00:00.000Z",
    };
    const state = makeState({ trackers, entries, experiments: [experiment] });

    renderWithApp(makeWidget("experiment", { trackerId: trackerA.id }), state);

    await waitFor(() => {
      expect(screen.getByText("Morning walk boost")).toBeInTheDocument();
    });
    expect(
      screen.getByText(
        "The observed change moved in the pre-registered direction.",
      ),
    ).toBeInTheDocument();
  });

  it("falls back to an empty state when no experiment matches the widget", async () => {
    const state = makeState({ trackers, entries, experiments: [] });
    renderWithApp(makeWidget("experiment"), state);
    await waitFor(() => {
      expect(
        screen.getByText("Pre-register an experiment in the Lab to see it here."),
      ).toBeInTheDocument();
    });
  });
});
