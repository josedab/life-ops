import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import {
  trackerEntrySchema,
  type TrackerEntry,
} from "@/domain/entry";

const DATABASE_NAME = "lifeops-local";
const DATABASE_VERSION = 1;

interface LifeOpsDatabase extends DBSchema {
  entries: {
    key: string;
    value: TrackerEntry;
    indexes: {
      "by-tracker": string;
      "by-local-date": string;
      "by-updated-at": string;
    };
  };
}

let databasePromise: Promise<IDBPDatabase<LifeOpsDatabase>> | undefined;

function getDatabase(): Promise<IDBPDatabase<LifeOpsDatabase>> {
  databasePromise ??= openDB<LifeOpsDatabase>(
    DATABASE_NAME,
    DATABASE_VERSION,
    {
      upgrade(database) {
        if (!database.objectStoreNames.contains("entries")) {
          const entries = database.createObjectStore("entries", {
            keyPath: "id",
          });
          entries.createIndex("by-tracker", "trackerId");
          entries.createIndex("by-local-date", "localDate");
          entries.createIndex("by-updated-at", "updatedAt");
        }
      },
    },
  );
  return databasePromise;
}

export async function readAllEntries(): Promise<TrackerEntry[]> {
  const result = await readEntriesWithIssues();
  if (result.invalid.length) {
    throw new Error(result.invalid[0].reason);
  }
  return result.entries;
}

export async function readEntriesWithIssues(): Promise<{
  entries: TrackerEntry[];
  invalid: Array<{ id: string; raw: unknown; reason: string }>;
}> {
  const database = await getDatabase();
  const entries = await database.getAll("entries");
  return entries.reduce<{
    entries: TrackerEntry[];
    invalid: Array<{ id: string; raw: unknown; reason: string }>;
  }>(
    (result, entry) => {
      const parsed = trackerEntrySchema.safeParse(entry);
      if (parsed.success) {
        result.entries.push(parsed.data);
      } else {
        result.invalid.push({
          id:
            typeof entry === "object" &&
            entry !== null &&
            "id" in entry &&
            typeof entry.id === "string"
              ? entry.id
              : "unknown",
          raw: entry,
          reason: parsed.error.message,
        });
      }
      return result;
    },
    { entries: [], invalid: [] },
  );
}

export async function writeEntry(entry: TrackerEntry): Promise<void> {
  const database = await getDatabase();
  await database.put("entries", trackerEntrySchema.parse(entry));
}

export async function writeEntries(entries: TrackerEntry[]): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction("entries", "readwrite");
  await Promise.all([
    ...entries.map((entry) =>
      transaction.store.put(trackerEntrySchema.parse(entry)),
    ),
    transaction.done,
  ]);
}

export async function replaceEntries(entries: TrackerEntry[]): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction("entries", "readwrite");
  await transaction.store.clear();
  for (const entry of entries) {
    await transaction.store.put(trackerEntrySchema.parse(entry));
  }
  await transaction.done;
}

export async function clearEntries(): Promise<void> {
  const database = await getDatabase();
  await database.clear("entries");
}

export async function deleteEntryRecord(id: string): Promise<void> {
  const database = await getDatabase();
  await database.delete("entries", id);
}

export function resetDatabaseConnectionForTests(): void {
  databasePromise = undefined;
}

export async function deleteDatabaseForTests(): Promise<void> {
  if (databasePromise) {
    const database = await databasePromise;
    database.close();
    databasePromise = undefined;
  }
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}

export async function writeRawEntryForTests(value: unknown): Promise<void> {
  const database = await getDatabase();
  await database.put("entries", value as TrackerEntry);
}
