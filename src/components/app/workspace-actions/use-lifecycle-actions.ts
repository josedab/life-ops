import { useCallback } from "react";

import type { WorkspaceActionDependencies } from "@/components/app/workspace-actions/types";
import {
  appStateSchema,
  EMPTY_APP_STATE,
  getBrowserTimezone,
  type AppState,
  type Preferences,
  type TimeRange,
} from "@/domain";
import { migrateAppState } from "@/infrastructure/storage/migrations";
import {
  LEGACY_WORKSPACE_KEY,
  WORKSPACE_METADATA_KEY,
} from "@/infrastructure/storage/browser-workspace-repository";
import { createSeedState } from "@/lib/seed";
import { createStateFromStarterBundle } from "@/lib/starter-bundles";

export function useLifecycleActions({
  dispatch,
  repository,
  now,
  idFactory,
  setPersistenceBlocked,
  setStorageNotice,
  setQuarantines,
}: WorkspaceActionDependencies & {
  setPersistenceBlocked: (blocked: boolean) => void;
  setStorageNotice: (notice: string | null) => void;
  setQuarantines: () => void;
}) {
  const updatePreferences = useCallback(
    (patch: Partial<Preferences>) =>
      dispatch({ type: "preferences/update", patch }),
    [dispatch],
  );
  const setHomeRange = useCallback(
    (homeRange: TimeRange) => updatePreferences({ homeRange }),
    [updatePreferences],
  );
  const replaceState = useCallback(
    async (nextState: AppState) => {
      const parsed = appStateSchema.parse(nextState);
      await repository.replaceWorkspace(parsed);
      dispatch({ type: "workspace/replace", state: parsed });
      setPersistenceBlocked(false);
    },
    [dispatch, repository, setPersistenceBlocked],
  );
  const importState = useCallback(
    async (raw: string) =>
      replaceState(migrateAppState(JSON.parse(raw))),
    [replaceState],
  );
  const startCleanWorkspace = useCallback(async () => {
    const timezone = getBrowserTimezone();
    await replaceState({
      ...EMPTY_APP_STATE,
      preferences: {
        ...EMPTY_APP_STATE.preferences,
        locale: navigator.language || "en",
        timezone,
        onboarding: "complete",
        ingestToken: idFactory("ingest"),
      },
    });
    setStorageNotice(null);
  }, [idFactory, replaceState, setStorageNotice]);
  const startWorkspaceFromTemplate = useCallback(
    async (bundleId: string) => {
      await replaceState(
        createStateFromStarterBundle({
          bundleId,
          now: now(),
          idFactory,
          locale: navigator.language || "en",
          timezone: getBrowserTimezone(),
        }),
      );
      setStorageNotice(null);
    },
    [idFactory, now, replaceState, setStorageNotice],
  );
  const resetDemo = useCallback(async () => {
    await replaceState(createSeedState(now()));
    setStorageNotice(null);
  }, [now, replaceState, setStorageNotice]);
  const markBackupComplete = useCallback(
    () => updatePreferences({ lastBackupAt: now().toISOString() }),
    [now, updatePreferences],
  );
  const discardUnreadableState = useCallback(
    async (sourceKey: string) => {
      await repository.discardUnreadableState(sourceKey);
      if (!isWorkspaceLevelQuarantine(sourceKey)) {
        setStorageNotice(null);
        return;
      }
      await replaceState({
        ...EMPTY_APP_STATE,
        preferences: {
          ...EMPTY_APP_STATE.preferences,
          locale: navigator.language || "en",
          timezone: getBrowserTimezone(),
        },
      });
      setStorageNotice(null);
    },
    [replaceState, repository, setStorageNotice],
  );
  const removeQuarantine = useCallback(
    (key: string) => {
      repository.removeQuarantine(key);
      setQuarantines();
    },
    [repository, setQuarantines],
  );
  return {
    updatePreferences,
    setHomeRange,
    replaceState,
    importState,
    startCleanWorkspace,
    startWorkspaceFromTemplate,
    resetDemo,
    markBackupComplete,
    discardUnreadableState,
    removeQuarantine,
  };
}

export function isWorkspaceLevelQuarantine(sourceKey: string): boolean {
  return (
    sourceKey === WORKSPACE_METADATA_KEY || sourceKey === LEGACY_WORKSPACE_KEY
  );
}
