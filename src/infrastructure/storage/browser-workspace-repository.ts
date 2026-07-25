import {
  appStateSchema,
  EMPTY_APP_STATE,
  getBrowserTimezone,
  type AppState,
} from "@/domain/app-state";
import {
  clearEntries,
  deleteEntryRecord,
  readEntriesWithIssues,
  replaceEntries,
  writeEntries,
  writeEntry,
} from "@/infrastructure/storage/indexeddb";
import { migrateAppState } from "@/infrastructure/storage/migrations";
import type {
  QuarantinedWorkspace,
  WorkspaceLoadResult,
  WorkspaceRepository,
} from "@/infrastructure/storage/workspace-repository";

export const WORKSPACE_METADATA_KEY = "lifeops.workspace.v2";
export const LEGACY_WORKSPACE_KEY = "lifeops.app-state.v1";
export const LEGACY_BACKUP_KEY = "lifeops.backup.pre-v2";
export const QUARANTINE_PREFIX = "lifeops.quarantine.";

type WorkspaceMetadata = Omit<AppState, "entries">;

function getEmptyState(): AppState {
  const timezone = getBrowserTimezone();
  return {
    ...EMPTY_APP_STATE,
    preferences: {
      ...EMPTY_APP_STATE.preferences,
      locale: navigator.language || "en",
      timezone,
    },
  };
}

function parseMetadata(raw: string, entries: AppState["entries"]): AppState {
  const metadata = JSON.parse(raw) as WorkspaceMetadata;
  return appStateSchema.parse({ ...metadata, entries });
}

function serializeMetadata(state: AppState): string {
  const metadata: Partial<AppState> = { ...state };
  delete metadata.entries;
  return JSON.stringify(metadata);
}

function quarantineRaw(
  sourceKey: string,
  raw: string,
  reason: string,
): QuarantinedWorkspace {
  const createdAt = new Date().toISOString();
  const key = `${QUARANTINE_PREFIX}${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
  const quarantine: QuarantinedWorkspace = {
    key,
    createdAt,
    reason,
    raw,
    sourceKey,
  };
  window.localStorage.setItem(key, JSON.stringify(quarantine));
  return quarantine;
}

async function migrateLegacyWorkspace(raw: string): Promise<AppState> {
  const migrated = migrateAppState(JSON.parse(raw));
  await replaceEntries(migrated.entries);
  window.localStorage.setItem(LEGACY_BACKUP_KEY, raw);
  window.localStorage.setItem(
    WORKSPACE_METADATA_KEY,
    serializeMetadata(migrated),
  );
  return migrated;
}

export class BrowserWorkspaceRepository implements WorkspaceRepository {
  async load(): Promise<WorkspaceLoadResult> {
    const metadataRaw = window.localStorage.getItem(WORKSPACE_METADATA_KEY);

    if (metadataRaw) {
      try {
        const result = await readEntriesWithIssues();
        for (const invalid of result.invalid) {
          quarantineRaw(
            `indexeddb:entries:${invalid.id}`,
            JSON.stringify(invalid.raw),
            invalid.reason,
          );
          await deleteEntryRecord(invalid.id);
        }
        return {
          state: parseMetadata(metadataRaw, result.entries),
          notice: result.invalid.length
            ? `${result.invalid.length} unreadable entr${
                result.invalid.length === 1 ? "y was" : "ies were"
              } quarantined while the rest of the workspace opened.`
            : undefined,
          persistenceBlocked: false,
        };
      } catch (error) {
        const reason =
          error instanceof Error ? error.message : "Unknown metadata error";
        return {
          state: getEmptyState(),
          notice:
            "LifeOps could not read the saved workspace. The original data was quarantined and has not been overwritten.",
          quarantine: quarantineRaw(
            WORKSPACE_METADATA_KEY,
            metadataRaw,
            reason,
          ),
          persistenceBlocked: true,
        };
      }
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_WORKSPACE_KEY);
    if (legacyRaw) {
      try {
        const state = await migrateLegacyWorkspace(legacyRaw);
        return {
          state,
          notice:
            "Your workspace was upgraded to the safer local storage format.",
          persistenceBlocked: false,
        };
      } catch (error) {
        const reason =
          error instanceof Error ? error.message : "Unknown migration error";
        return {
          state: getEmptyState(),
          notice:
            "LifeOps could not migrate the saved workspace. The original data was quarantined and has not been overwritten.",
          quarantine: quarantineRaw(
            LEGACY_WORKSPACE_KEY,
            legacyRaw,
            reason,
          ),
          persistenceBlocked: true,
        };
      }
    }

    return {
      state: getEmptyState(),
      persistenceBlocked: false,
    };
  }

  async saveMetadata(state: AppState): Promise<void> {
    window.localStorage.setItem(
      WORKSPACE_METADATA_KEY,
      serializeMetadata(appStateSchema.parse(state)),
    );
  }

  async putEntry(entry: AppState["entries"][number]): Promise<void> {
    await writeEntry(entry);
  }

  async putEntries(entries: AppState["entries"]): Promise<void> {
    await writeEntries(entries);
  }

  async replaceWorkspace(state: AppState): Promise<void> {
    const parsed = appStateSchema.parse(state);
    await replaceEntries(parsed.entries);
    await this.saveMetadata(parsed);
  }

  async clearWorkspace(): Promise<void> {
    await clearEntries();
    window.localStorage.removeItem(WORKSPACE_METADATA_KEY);
    window.localStorage.removeItem(LEGACY_WORKSPACE_KEY);
  }

  listQuarantines(): QuarantinedWorkspace[] {
    return Object.keys(window.localStorage)
      .filter((key) => key.startsWith(QUARANTINE_PREFIX))
      .flatMap((key) => {
        const raw = window.localStorage.getItem(key);
        if (!raw) {
          return [];
        }
        try {
          return [JSON.parse(raw) as QuarantinedWorkspace];
        } catch {
          return [];
        }
      })
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  removeQuarantine(key: string): void {
    window.localStorage.removeItem(key);
  }

  async discardUnreadableState(sourceKey: string): Promise<void> {
    if (sourceKey.startsWith("indexeddb:entries:")) {
      await deleteEntryRecord(sourceKey.slice("indexeddb:entries:".length));
      return;
    }
    if (
      sourceKey !== WORKSPACE_METADATA_KEY &&
      sourceKey !== LEGACY_WORKSPACE_KEY
    ) {
      throw new Error("Refusing to discard an unknown storage key");
    }
    window.localStorage.removeItem(sourceKey);
    await clearEntries();
  }
}
