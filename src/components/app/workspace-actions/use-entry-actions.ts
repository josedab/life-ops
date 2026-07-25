import { useCallback } from "react";

import {
  currentLocalDate,
  trackerEntrySchema,
  type EntryDraft,
  type TrackerEntry,
} from "@/domain";
import type { WorkspaceActionDependencies } from "@/components/app/workspace-actions/types";

export function useEntryActions({
  dispatch,
  stateRef,
  repository,
  now,
  idFactory,
  reportStorageError,
}: WorkspaceActionDependencies) {
  const persistEntry = useCallback(
    (entry: TrackerEntry) => {
      void repository
        .putEntry(entry)
        .catch(() =>
          reportStorageError(
            "The entry is available in this session, but could not be saved locally.",
          ),
        );
    },
    [reportStorageError, repository],
  );

  const addEntry = useCallback(
    (draft: EntryDraft) => {
      const timestamp = now().toISOString();
      const timezone = draft.timezone ?? stateRef.current.preferences.timezone;
      const entry = trackerEntrySchema.parse({
        schemaVersion: 2,
        id: idFactory("entry"),
        ownerId: stateRef.current.profile.id,
        trackerId: draft.trackerId,
        occurredAt: draft.occurredAt,
        localDate:
          draft.localDate ??
          currentLocalDate(new Date(draft.occurredAt), timezone),
        timezone,
        status: draft.status ?? "logged",
        values: draft.values,
        note: draft.note,
        source: draft.source ?? { kind: "manual" },
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      dispatch({ type: "entry/add", entry });
      persistEntry(entry);
      return entry;
    },
    [dispatch, idFactory, now, persistEntry, stateRef],
  );

  const updateEntry = useCallback(
    (entryId: string, patch: Partial<EntryDraft>) => {
      const current = stateRef.current.entries.find(
        (entry) => entry.id === entryId,
      );
      if (!current) {
        return null;
      }
      const occurredAt = patch.occurredAt ?? current.occurredAt;
      const timezone = patch.timezone ?? current.timezone;
      const entry = trackerEntrySchema.parse({
        ...current,
        ...patch,
        id: current.id,
        ownerId: current.ownerId,
        trackerId: patch.trackerId ?? current.trackerId,
        createdAt: current.createdAt,
        occurredAt,
        localDate:
          patch.localDate ?? currentLocalDate(new Date(occurredAt), timezone),
        timezone,
        updatedAt: now().toISOString(),
      });
      dispatch({ type: "entry/update", entry });
      persistEntry(entry);
      return entry;
    },
    [dispatch, now, persistEntry, stateRef],
  );

  const deleteEntry = useCallback(
    (entryId: string) => {
      const entry = stateRef.current.entries.find(
        (candidate) => candidate.id === entryId,
      );
      if (!entry) {
        return null;
      }
      const deletedAt = now().toISOString();
      const deleted = trackerEntrySchema.parse({
        ...entry,
        deletedAt,
        updatedAt: deletedAt,
      });
      dispatch({ type: "entry/soft-delete", entryId, deletedAt });
      persistEntry(deleted);
      return entry;
    },
    [dispatch, now, persistEntry, stateRef],
  );

  const restoreEntry = useCallback(
    (entryId: string) => {
      const entry = stateRef.current.entries.find(
        (candidate) => candidate.id === entryId,
      );
      if (!entry) {
        return;
      }
      const updatedAt = now().toISOString();
      const restoredValue = { ...entry, updatedAt };
      delete restoredValue.deletedAt;
      const restored = trackerEntrySchema.parse(restoredValue);
      dispatch({ type: "entry/restore", entryId, updatedAt });
      persistEntry(restored);
    },
    [dispatch, now, persistEntry, stateRef],
  );

  const importEntries = useCallback(
    (entries: TrackerEntry[]) => {
      const parsed = entries.map((entry) => trackerEntrySchema.parse(entry));
      dispatch({ type: "entry/import", entries: parsed });
      void repository
        .putEntries(parsed)
        .catch(() =>
          reportStorageError(
            "Imported entries are visible in this session, but could not be saved locally.",
          ),
        );
    },
    [dispatch, reportStorageError, repository],
  );

  const importEntryDrafts = useCallback(
    (drafts: EntryDraft[]) => {
      const timestamp = now().toISOString();
      const ownerId = stateRef.current.profile.id;
      const defaultTimezone = stateRef.current.preferences.timezone;
      const entries = drafts.map((draft) => {
        const timezone = draft.timezone ?? defaultTimezone;
        return trackerEntrySchema.parse({
          schemaVersion: 2,
          id: idFactory("entry"),
          ownerId,
          trackerId: draft.trackerId,
          occurredAt: draft.occurredAt,
          localDate:
            draft.localDate ??
            currentLocalDate(new Date(draft.occurredAt), timezone),
          timezone,
          status: draft.status ?? "logged",
          values: draft.values,
          note: draft.note,
          source: draft.source ?? {
            kind: "import",
            importedAt: timestamp,
          },
          createdAt: timestamp,
          updatedAt: timestamp,
        });
      });
      dispatch({ type: "entry/import", entries });
      void repository
        .putEntries(entries)
        .catch(() =>
          reportStorageError(
            "Imported entries are visible in this session, but could not be saved locally.",
          ),
        );
      return entries;
    },
    [dispatch, idFactory, now, reportStorageError, repository, stateRef],
  );

  return {
    addEntry,
    updateEntry,
    deleteEntry,
    restoreEntry,
    importEntries,
    importEntryDrafts,
  };
}
