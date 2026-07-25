import { createContext, useContext } from "react";

import type {
  AIAuditEvent,
  Annotation,
  AnnotationDraft,
  AppState,
  Dashboard,
  DashboardDraft,
  DashboardWidget,
  EntryDraft,
  Experiment,
  ExperimentDraft,
  PersonalSlo,
  PersonalSloDraft,
  Preferences,
  TimeRange,
  Tracker,
  TrackerDraft,
  TrackerEntry,
  WeeklyReview,
  WidgetDraft,
  WidgetLayout,
} from "@/domain";
import type { QuarantinedWorkspace } from "@/infrastructure/storage/workspace-repository";

export type WorkspaceActions = {
  addTracker: (draft: TrackerDraft) => Tracker;
  updateTracker: (trackerId: string, patch: Partial<Tracker>) => void;
  addEntry: (draft: EntryDraft) => TrackerEntry;
  updateEntry: (
    entryId: string,
    patch: Partial<EntryDraft>,
  ) => TrackerEntry | null;
  deleteEntry: (entryId: string) => TrackerEntry | null;
  restoreEntry: (entryId: string) => void;
  importEntries: (entries: TrackerEntry[]) => void;
  importEntryDrafts: (drafts: EntryDraft[]) => TrackerEntry[];
  createDashboard: (draft: DashboardDraft) => Dashboard;
  updateDashboard: (dashboardId: string, patch: Partial<Dashboard>) => void;
  deleteDashboard: (dashboardId: string) => void;
  addWidget: (dashboardId: string, draft: WidgetDraft) => DashboardWidget;
  updateWidget: (
    dashboardId: string,
    widgetId: string,
    patch: Partial<DashboardWidget>,
  ) => void;
  removeWidget: (dashboardId: string, widgetId: string) => void;
  updateWidgetLayouts: (
    dashboardId: string,
    updates: Array<{ id: string; layout: Partial<WidgetLayout> }>,
  ) => void;
  addAnnotation: (draft: AnnotationDraft) => Annotation;
  updateAnnotation: (
    annotationId: string,
    patch: Partial<Annotation>,
  ) => void;
  deleteAnnotation: (annotationId: string) => void;
  saveWeeklyReview: (review: WeeklyReview) => void;
  addExperiment: (draft: ExperimentDraft) => Experiment;
  updateExperiment: (
    experimentId: string,
    patch: Partial<Experiment>,
  ) => void;
  addSlo: (draft: PersonalSloDraft) => PersonalSlo;
  updateSlo: (sloId: string, patch: Partial<PersonalSlo>) => void;
  deleteSlo: (sloId: string) => void;
  appendAIAudit: (event: Omit<AIAuditEvent, "id" | "occurredAt">) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  setHomeRange: (range: TimeRange) => void;
  replaceState: (state: AppState) => Promise<void>;
  importState: (raw: string) => Promise<void>;
  startCleanWorkspace: () => Promise<void>;
  startWorkspaceFromTemplate: (bundleId: string) => Promise<void>;
  resetDemo: () => Promise<void>;
  markBackupComplete: () => void;
  discardUnreadableState: (sourceKey: string) => Promise<void>;
  removeQuarantine: (key: string) => void;
};

export type WorkspaceContextValue = WorkspaceActions & {
  state: AppState;
  hydrated: boolean;
  storageNotice: string | null;
  persistenceBlocked: boolean;
  quarantines: QuarantinedWorkspace[];
};

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(
  null,
);

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within AppProvider");
  }
  return context;
}
