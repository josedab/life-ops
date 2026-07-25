import { z } from "zod";

import {
  appStateSchema,
  getBrowserTimezone,
  type AppState,
} from "@/domain/app-state";
import { toLocalDate } from "@/domain/time";
import { legacyAppStateV1Schema } from "@/infrastructure/storage/legacy-v1";

export const CURRENT_STATE_VERSION = 2;

type MigrationDefaults = {
  locale: string;
  timezone: string;
};

function getMigrationDefaults(): MigrationDefaults {
  return {
    locale:
      typeof navigator === "undefined" ? "en" : navigator.language || "en",
    timezone: getBrowserTimezone(),
  };
}

export function migrateAppState(
  input: unknown,
  defaults: MigrationDefaults = getMigrationDefaults(),
): AppState {
  const version = z
    .object({ version: z.number().int().positive() })
    .passthrough()
    .parse(input).version;

  if (version === CURRENT_STATE_VERSION) {
    return appStateSchema.parse(input);
  }

  if (version !== 1) {
    throw new Error(`Unsupported LifeOps state version: ${version}`);
  }

  const legacy = legacyAppStateV1Schema.parse(input);
  const ownerId = legacy.profile.id;

  return appStateSchema.parse({
    version: CURRENT_STATE_VERSION,
    profile: legacy.profile,
    trackers: legacy.trackers.map((tracker) => ({
      ...tracker,
      schemaVersion: 2,
      ownerId,
      excludeFromAI: false,
    })),
    entries: legacy.entries.map((entry) => ({
      ...entry,
      schemaVersion: 2,
      ownerId,
      localDate: toLocalDate(entry.occurredAt, defaults.timezone),
      timezone: defaults.timezone,
      status: "logged",
      source: {
        kind: "manual",
      },
    })),
    dashboards: legacy.dashboards.map((dashboard) => ({
      ...dashboard,
      schemaVersion: 2,
      ownerId,
      widgets: dashboard.widgets.map((widget) => ({
        ...widget,
        schemaVersion: 2,
      })),
    })),
    annotations: [],
    weeklyReviews: [],
    experiments: [],
    slos: [],
    aiAuditLog: [],
    preferences: {
      ...legacy.preferences,
      locale: defaults.locale,
      timezone: defaults.timezone,
      onboarding: "demo",
    },
  });
}
