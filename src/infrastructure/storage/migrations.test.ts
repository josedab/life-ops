import { describe, expect, it } from "vitest";

import { appStateSchema } from "@/domain";
import { migrateAppState } from "@/infrastructure/storage/migrations";
import { makeLegacyStateV1, makeState } from "@/test/fixtures";

describe("migrateAppState", () => {
  it("migrates v1 without losing record identities", () => {
    const migrated = migrateAppState(makeLegacyStateV1(), {
      locale: "en-GB",
      timezone: "Europe/Madrid",
    });

    expect(appStateSchema.parse(migrated)).toEqual(migrated);
    expect(migrated.version).toBe(2);
    expect(migrated.trackers[0].id).toBe("tracker-a");
    expect(migrated.entries[0]).toMatchObject({
      id: "entry-a",
      localDate: "2026-07-20",
      timezone: "Europe/Madrid",
      status: "logged",
      source: { kind: "manual" },
    });
    expect(migrated.dashboards[0].widgets[0].schemaVersion).toBe(2);
    expect(migrated.preferences.onboarding).toBe("demo");
  });

  it("is idempotent for current state", () => {
    const state = makeState();
    expect(migrateAppState(state)).toEqual(state);
  });

  it("rejects unknown future versions", () => {
    expect(() => migrateAppState({ version: 99 })).toThrow(
      "Unsupported LifeOps state version",
    );
  });
});
