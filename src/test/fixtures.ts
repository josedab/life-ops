import type {
  AppState,
  Dashboard,
  Tracker,
  TrackerEntry,
} from "@/domain";

export const NOW = new Date("2026-07-25T12:00:00.000Z");

export function makeTracker(
  overrides: Partial<Tracker> = {},
): Tracker {
  return {
    schemaVersion: 2,
    id: "tracker-a",
    ownerId: "local-user",
    name: "Focus",
    description: "Focused minutes",
    category: "Mind",
    color: "#315cdd",
    icon: "brain",
    kind: "duration",
    fields: [
      {
        id: "minutes",
        label: "Minutes",
        type: "duration",
        unit: "min",
        min: 0,
        required: true,
      },
    ],
    primaryFieldId: "minutes",
    cadence: "daily",
    goal: {
      type: "target",
      target: 60,
      period: "day",
      direction: "at_least",
    },
    excludeFromAI: false,
    createdAt: "2026-01-01T12:00:00.000Z",
    updatedAt: "2026-01-01T12:00:00.000Z",
    archived: false,
    ...overrides,
  };
}

export function makeEntry(
  overrides: Partial<TrackerEntry> = {},
): TrackerEntry {
  const occurredAt = overrides.occurredAt ?? "2026-07-20T12:00:00.000Z";
  return {
    schemaVersion: 2,
    id: "entry-a",
    ownerId: "local-user",
    trackerId: "tracker-a",
    occurredAt,
    localDate: occurredAt.slice(0, 10),
    timezone: "UTC",
    status: "logged",
    values: { minutes: 60 },
    source: { kind: "manual" },
    createdAt: occurredAt,
    updatedAt: occurredAt,
    ...overrides,
  };
}

export function makeDashboard(
  overrides: Partial<Dashboard> = {},
): Dashboard {
  return {
    schemaVersion: 2,
    id: "dashboard-a",
    ownerId: "local-user",
    title: "Focus dashboard",
    description: "",
    category: "Mind",
    accent: "#315cdd",
    defaultRange: "30d",
    widgets: [
      {
        schemaVersion: 2,
        id: "widget-a",
        type: "trend",
        title: "Focus trend",
        trackerId: "tracker-a",
        fieldId: "minutes",
        aggregation: "sum",
        range: "30d",
        showGoal: true,
        layout: { x: 0, y: 0, w: 6, h: 4 },
      },
    ],
    createdAt: "2026-01-01T12:00:00.000Z",
    updatedAt: "2026-01-01T12:00:00.000Z",
    ...overrides,
  };
}

export function makeState(overrides: Partial<AppState> = {}): AppState {
  return {
    version: 2,
    profile: { id: "local-user", displayName: "Alex" },
    trackers: [makeTracker()],
    entries: [makeEntry()],
    dashboards: [makeDashboard()],
    annotations: [],
    weeklyReviews: [],
    experiments: [],
    slos: [],
    aiAuditLog: [],
    preferences: {
      homeRange: "30d",
      weekStartsOn: 1,
      locale: "en",
      timezone: "UTC",
      onboarding: "complete",
      ingestToken: "ingest-token-123456789",
    },
    ...overrides,
  };
}

export function makeLegacyStateV1() {
  return {
    version: 1 as const,
    profile: { id: "local-user", displayName: "Alex" },
    trackers: [
      {
        ...makeTracker(),
        schemaVersion: 1 as const,
        ownerId: undefined,
        implementationIntention: undefined,
        excludeFromAI: undefined,
      },
    ],
    entries: [
      {
        schemaVersion: 1 as const,
        id: "entry-a",
        trackerId: "tracker-a",
        occurredAt: "2026-07-20T12:00:00.000Z",
        values: { minutes: 60 },
        createdAt: "2026-07-20T12:00:00.000Z",
        updatedAt: "2026-07-20T12:00:00.000Z",
      },
    ],
    dashboards: [
      {
        ...makeDashboard(),
        schemaVersion: 1 as const,
        ownerId: undefined,
        widgets: makeDashboard().widgets.map((widget) => ({
          ...widget,
          schemaVersion: 1 as const,
        })),
      },
    ],
    preferences: {
      homeRange: "30d" as const,
      weekStartsOn: 1 as const,
    },
  };
}
