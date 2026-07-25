"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  WorkspaceContext,
  useWorkspace,
  type WorkspaceContextValue,
} from "@/application/workspace/workspace-context";
import { workspaceReducer } from "@/application/workspace/workspace-reducer";
import { useEntryActions } from "@/components/app/workspace-actions/use-entry-actions";
import { useLifecycleActions } from "@/components/app/workspace-actions/use-lifecycle-actions";
import { useReviewLabActions } from "@/components/app/workspace-actions/use-review-lab-actions";
import { useTrackerDashboardActions } from "@/components/app/workspace-actions/use-tracker-dashboard-actions";
import { EMPTY_APP_STATE } from "@/domain";
import { BrowserWorkspaceRepository } from "@/infrastructure/storage/browser-workspace-repository";
import type { WorkspaceRepository } from "@/infrastructure/storage/workspace-repository";
import { createId } from "@/lib/utils";

type AppProviderProps = {
  children: ReactNode;
  repository?: WorkspaceRepository;
  now?: () => Date;
  idFactory?: (prefix: string) => string;
};

export function AppProvider({
  children,
  repository,
  now = () => new Date(),
  idFactory = createId,
}: AppProviderProps) {
  const [workspaceRepository] = useState<WorkspaceRepository>(
    () => repository ?? new BrowserWorkspaceRepository(),
  );
  const [state, dispatch] = useReducer(workspaceReducer, EMPTY_APP_STATE);
  const stateRef = useRef(state);
  const [hydrated, setHydrated] = useState(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [persistenceBlocked, setPersistenceBlocked] = useState(false);
  const [quarantines, setQuarantines] = useState<
    ReturnType<WorkspaceRepository["listQuarantines"]>
  >([]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    void workspaceRepository.load().then((result) => {
      if (cancelled) {
        return;
      }
      dispatch({ type: "workspace/replace", state: result.state });
      setStorageNotice(result.notice ?? null);
      setPersistenceBlocked(result.persistenceBlocked);
      setQuarantines(workspaceRepository.listQuarantines());
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [workspaceRepository]);

  useEffect(() => {
    if (!hydrated || persistenceBlocked) {
      return;
    }
    const persist = () => {
      void workspaceRepository.saveMetadata(state).catch(() => {
        setStorageNotice(
          "Changes are active for this session, but workspace metadata could not be saved.",
        );
      });
    };
    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(persist, { timeout: 1_000 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timeoutId = window.setTimeout(persist, 150);
    return () => window.clearTimeout(timeoutId);
  }, [hydrated, persistenceBlocked, state, workspaceRepository]);

  const reportStorageError = useCallback(
    (message: string) => setStorageNotice(message),
    [],
  );
  const dependencies = {
    dispatch,
    stateRef,
    repository: workspaceRepository,
    now,
    idFactory,
    reportStorageError,
  };
  const entryActions = useEntryActions(dependencies);
  const trackerDashboardActions = useTrackerDashboardActions(dependencies);
  const reviewLabActions = useReviewLabActions(dependencies);
  const refreshQuarantines = useCallback(
    () => setQuarantines(workspaceRepository.listQuarantines()),
    [workspaceRepository],
  );
  const lifecycleActions = useLifecycleActions({
    ...dependencies,
    setPersistenceBlocked,
    setStorageNotice,
    setQuarantines: refreshQuarantines,
  });

  const value: WorkspaceContextValue = {
    state,
    hydrated,
    storageNotice,
    persistenceBlocked,
    quarantines,
    ...entryActions,
    ...trackerDashboardActions,
    ...reviewLabActions,
    ...lifecycleActions,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export const useApp = useWorkspace;
