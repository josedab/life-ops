import { useCallback } from "react";

import type { WorkspaceActionDependencies } from "@/components/app/workspace-actions/types";
import {
  trackerSchema,
  type Dashboard,
  type DashboardDraft,
  type DashboardWidget,
  type Tracker,
  type TrackerDraft,
  type WidgetDraft,
  type WidgetLayout,
} from "@/domain";

export function useTrackerDashboardActions({
  dispatch,
  stateRef,
  now,
  idFactory,
}: WorkspaceActionDependencies) {
  const addTracker = useCallback(
    (draft: TrackerDraft) => {
      const timestamp = now().toISOString();
      const tracker = trackerSchema.parse({
        schemaVersion: 2,
        id: idFactory("tracker"),
        ownerId: stateRef.current.profile.id,
        ...draft,
        excludeFromAI: draft.excludeFromAI ?? false,
        archived: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      dispatch({ type: "tracker/add", tracker });
      return tracker;
    },
    [dispatch, idFactory, now, stateRef],
  );

  const updateTracker = useCallback(
    (trackerId: string, patch: Partial<Tracker>) => {
      dispatch({
        type: "tracker/update",
        trackerId,
        patch,
        updatedAt: now().toISOString(),
      });
    },
    [dispatch, now],
  );

  const createDashboard = useCallback(
    (draft: DashboardDraft) => {
      const timestamp = now().toISOString();
      const dashboard: Dashboard = {
        schemaVersion: 2,
        id: idFactory("dashboard"),
        ownerId: stateRef.current.profile.id,
        ...draft,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      dispatch({ type: "dashboard/add", dashboard });
      return dashboard;
    },
    [dispatch, idFactory, now, stateRef],
  );

  const updateDashboard = useCallback(
    (dashboardId: string, patch: Partial<Dashboard>) => {
      dispatch({
        type: "dashboard/update",
        dashboardId,
        patch,
        updatedAt: now().toISOString(),
      });
    },
    [dispatch, now],
  );

  const deleteDashboard = useCallback(
    (dashboardId: string) =>
      dispatch({ type: "dashboard/delete", dashboardId }),
    [dispatch],
  );

  const addWidget = useCallback(
    (dashboardId: string, draft: WidgetDraft) => {
      const widget: DashboardWidget = {
        schemaVersion: 2,
        id: idFactory("widget"),
        ...draft,
      };
      dispatch({
        type: "widget/add",
        dashboardId,
        widget,
        updatedAt: now().toISOString(),
      });
      return widget;
    },
    [dispatch, idFactory, now],
  );

  const updateWidget = useCallback(
    (
      dashboardId: string,
      widgetId: string,
      patch: Partial<DashboardWidget>,
    ) => {
      dispatch({
        type: "widget/update",
        dashboardId,
        widgetId,
        patch,
        updatedAt: now().toISOString(),
      });
    },
    [dispatch, now],
  );

  const removeWidget = useCallback(
    (dashboardId: string, widgetId: string) => {
      dispatch({
        type: "widget/remove",
        dashboardId,
        widgetId,
        updatedAt: now().toISOString(),
      });
    },
    [dispatch, now],
  );

  const updateWidgetLayouts = useCallback(
    (
      dashboardId: string,
      updates: Array<{ id: string; layout: Partial<WidgetLayout> }>,
    ) => {
      if (updates.length) {
        dispatch({
          type: "widget/layouts",
          dashboardId,
          updates,
          updatedAt: now().toISOString(),
        });
      }
    },
    [dispatch, now],
  );

  return {
    addTracker,
    updateTracker,
    createDashboard,
    updateDashboard,
    deleteDashboard,
    addWidget,
    updateWidget,
    removeWidget,
    updateWidgetLayouts,
  };
}
