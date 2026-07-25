import { describe, expect, it } from "vitest";

import { appStateSchema } from "@/domain";
import { createSeedState } from "@/lib/seed";

describe("seed data", () => {
  it("always satisfies the current workspace schema", () => {
    const state = createSeedState(new Date("2026-07-25T12:00:00.000Z"));
    expect(appStateSchema.parse(state)).toEqual(state);
    expect(state.entries.every((entry) => entry.localDate)).toBe(true);
  });
});
