import { describe, expect, it } from "vitest";

import {
  createBackupBundle,
  parseBackupInput,
  previewBackup,
} from "@/lib/backup";
import { makeLegacyStateV1, makeState, NOW } from "@/test/fixtures";

describe("backup bundles", () => {
  it("round-trips with integrity metadata", () => {
    const entry = {
      ...makeState().entries[0],
      deletedAt: "2026-07-25T12:00:00.000Z",
    };
    const state = makeState({ entries: [entry] });
    const bundle = createBackupBundle(state, [], NOW);
    expect(parseBackupInput(JSON.stringify(bundle))).toEqual(bundle);
    expect(previewBackup(state, bundle).entries).toEqual({
      current: 1,
      incoming: 1,
    });
  });

  it("accepts and migrates legacy raw workspace exports", () => {
    const bundle = parseBackupInput(JSON.stringify(makeLegacyStateV1()));
    expect(bundle.state.version).toBe(2);
  });

  it("rejects tampered content", () => {
    const bundle = createBackupBundle(makeState(), [], NOW);
    expect(() =>
      parseBackupInput(
        JSON.stringify({
          ...bundle,
          state: { ...bundle.state, trackers: [] },
        }),
      ),
    ).toThrow("checksum");
  });
});
