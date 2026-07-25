import { beforeEach, describe, expect, it } from "vitest";

import {
  BrowserWorkspaceRepository,
  LEGACY_BACKUP_KEY,
  LEGACY_WORKSPACE_KEY,
  WORKSPACE_METADATA_KEY,
} from "@/infrastructure/storage/browser-workspace-repository";
import {
  deleteDatabaseForTests,
  readAllEntries,
  writeRawEntryForTests,
} from "@/infrastructure/storage/indexeddb";
import {
  makeLegacyStateV1,
  makeState,
} from "@/test/fixtures";

describe("BrowserWorkspaceRepository", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await deleteDatabaseForTests();
  });

  it("migrates the v1 blob and preserves a raw backup", async () => {
    const legacy = JSON.stringify(makeLegacyStateV1());
    window.localStorage.setItem(LEGACY_WORKSPACE_KEY, legacy);

    const result = await new BrowserWorkspaceRepository().load();

    expect(result.persistenceBlocked).toBe(false);
    expect(result.state.version).toBe(2);
    expect(await readAllEntries()).toHaveLength(1);
    expect(window.localStorage.getItem(LEGACY_BACKUP_KEY)).toBe(legacy);
    expect(window.localStorage.getItem(WORKSPACE_METADATA_KEY)).toContain(
      '"version":2',
    );
  });

  it("quarantines invalid data without overwriting the source", async () => {
    const raw = '{"version":2,"broken":true}';
    window.localStorage.setItem(WORKSPACE_METADATA_KEY, raw);

    const repository = new BrowserWorkspaceRepository();
    const result = await repository.load();

    expect(result.persistenceBlocked).toBe(true);
    expect(result.quarantine?.raw).toBe(raw);
    expect(window.localStorage.getItem(WORKSPACE_METADATA_KEY)).toBe(raw);
    expect(repository.listQuarantines()).toHaveLength(1);
  });

  it("stores metadata separately from entries", async () => {
    const repository = new BrowserWorkspaceRepository();
    const state = makeState();

    await repository.replaceWorkspace(state);

    const metadata = window.localStorage.getItem(WORKSPACE_METADATA_KEY);
    expect(metadata).not.toContain('"entries"');
    expect(await readAllEntries()).toEqual(state.entries);
  });

  it("updates individual entries and can clear the workspace", async () => {
    const repository = new BrowserWorkspaceRepository();
    const state = makeState();
    await repository.replaceWorkspace(state);
    await repository.putEntry({
      ...state.entries[0],
      values: { minutes: 120 },
    });
    expect((await readAllEntries())[0].values).toEqual({ minutes: 120 });

    await repository.clearWorkspace();
    expect(await readAllEntries()).toEqual([]);
    expect(window.localStorage.getItem(WORKSPACE_METADATA_KEY)).toBeNull();
  });

  it("allows explicit quarantine removal and source discard", async () => {
    const raw = '{"version":2,"broken":true}';
    window.localStorage.setItem(WORKSPACE_METADATA_KEY, raw);
    const repository = new BrowserWorkspaceRepository();
    const result = await repository.load();
    const quarantine = result.quarantine!;

    repository.removeQuarantine(quarantine.key);
    expect(repository.listQuarantines()).toEqual([]);

    await repository.discardUnreadableState(WORKSPACE_METADATA_KEY);
    expect(window.localStorage.getItem(WORKSPACE_METADATA_KEY)).toBeNull();
    await expect(
      repository.discardUnreadableState("unexpected-key"),
    ).rejects.toThrow("Refusing");
  });

  it("quarantines only malformed entry records and opens the rest", async () => {
    const repository = new BrowserWorkspaceRepository();
    await repository.replaceWorkspace(makeState());
    await writeRawEntryForTests({
      id: "broken-entry",
      trackerId: "tracker-a",
      occurredAt: "not-a-date",
    });

    const result = await repository.load();

    expect(result.persistenceBlocked).toBe(false);
    expect(result.state.entries).toHaveLength(1);
    expect(result.notice).toContain("1 unreadable entry");
    expect(repository.listQuarantines()[0].sourceKey).toBe(
      "indexeddb:entries:broken-entry",
    );
    await repository.load();
    expect(repository.listQuarantines()).toHaveLength(1);
    await expect(
      repository.discardUnreadableState(
        "indexeddb:entries:broken-entry",
      ),
    ).resolves.toBeUndefined();
  });
});
