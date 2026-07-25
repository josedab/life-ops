import type {
  AIAuditEvent,
  Annotation,
  AppState,
  Dashboard,
  DashboardWidget,
  Experiment,
  PersonalSlo,
  Preferences,
  Tracker,
  TrackerEntry,
  WeeklyReview,
  WidgetLayout,
} from "@/domain";

export type WorkspaceAction =
  | { type: "workspace/replace"; state: AppState }
  | { type: "tracker/add"; tracker: Tracker }
  | {
      type: "tracker/update";
      trackerId: string;
      patch: Partial<Tracker>;
      updatedAt: string;
    }
  | { type: "entry/add"; entry: TrackerEntry }
  | { type: "entry/update"; entry: TrackerEntry }
  | {
      type: "entry/soft-delete";
      entryId: string;
      deletedAt: string;
    }
  | { type: "entry/restore"; entryId: string; updatedAt: string }
  | { type: "entry/import"; entries: TrackerEntry[] }
  | { type: "dashboard/add"; dashboard: Dashboard }
  | {
      type: "dashboard/update";
      dashboardId: string;
      patch: Partial<Dashboard>;
      updatedAt: string;
    }
  | { type: "dashboard/delete"; dashboardId: string }
  | {
      type: "widget/add";
      dashboardId: string;
      widget: DashboardWidget;
      updatedAt: string;
    }
  | {
      type: "widget/update";
      dashboardId: string;
      widgetId: string;
      patch: Partial<DashboardWidget>;
      updatedAt: string;
    }
  | {
      type: "widget/remove";
      dashboardId: string;
      widgetId: string;
      updatedAt: string;
    }
  | {
      type: "widget/layouts";
      dashboardId: string;
      updates: Array<{ id: string; layout: Partial<WidgetLayout> }>;
      updatedAt: string;
    }
  | { type: "annotation/add"; annotation: Annotation }
  | {
      type: "annotation/update";
      annotationId: string;
      patch: Partial<Annotation>;
      updatedAt: string;
    }
  | { type: "annotation/delete"; annotationId: string }
  | { type: "review/upsert"; review: WeeklyReview }
  | { type: "experiment/add"; experiment: Experiment }
  | {
      type: "experiment/update";
      experimentId: string;
      patch: Partial<Experiment>;
      updatedAt: string;
    }
  | { type: "slo/add"; slo: PersonalSlo }
  | {
      type: "slo/update";
      sloId: string;
      patch: Partial<PersonalSlo>;
      updatedAt: string;
    }
  | { type: "slo/delete"; sloId: string }
  | { type: "preferences/update"; patch: Partial<Preferences> }
  | { type: "ai-audit/add"; event: AIAuditEvent };

function replaceById<T extends { id: string }>(
  values: T[],
  id: string,
  replace: (value: T) => T,
): T[] {
  return values.map((value) => (value.id === id ? replace(value) : value));
}

export function workspaceReducer(
  state: AppState,
  action: WorkspaceAction,
): AppState {
  switch (action.type) {
    case "workspace/replace":
      return action.state;
    case "tracker/add":
      return { ...state, trackers: [...state.trackers, action.tracker] };
    case "tracker/update":
      return {
        ...state,
        trackers: replaceById(state.trackers, action.trackerId, (tracker) => ({
          ...tracker,
          ...action.patch,
          id: tracker.id,
          ownerId: tracker.ownerId,
          createdAt: tracker.createdAt,
          updatedAt: action.updatedAt,
        })),
      };
    case "entry/add":
      return { ...state, entries: [...state.entries, action.entry] };
    case "entry/update":
      return {
        ...state,
        entries: replaceById(state.entries, action.entry.id, () => action.entry),
      };
    case "entry/soft-delete":
      return {
        ...state,
        entries: replaceById(state.entries, action.entryId, (entry) => ({
          ...entry,
          deletedAt: action.deletedAt,
          updatedAt: action.deletedAt,
        })),
      };
    case "entry/restore":
      return {
        ...state,
        entries: replaceById(state.entries, action.entryId, (entry) => {
          const restored = { ...entry, updatedAt: action.updatedAt };
          delete restored.deletedAt;
          return restored;
        }),
      };
    case "entry/import": {
      const importedById = new Map(
        action.entries.map((entry) => [entry.id, entry]),
      );
      const retained = state.entries.filter(
        (entry) => !importedById.has(entry.id),
      );
      return { ...state, entries: [...retained, ...action.entries] };
    }
    case "dashboard/add":
      return { ...state, dashboards: [...state.dashboards, action.dashboard] };
    case "dashboard/update":
      return {
        ...state,
        dashboards: replaceById(
          state.dashboards,
          action.dashboardId,
          (dashboard) => ({
            ...dashboard,
            ...action.patch,
            id: dashboard.id,
            ownerId: dashboard.ownerId,
            createdAt: dashboard.createdAt,
            updatedAt: action.updatedAt,
          }),
        ),
      };
    case "dashboard/delete":
      return {
        ...state,
        dashboards: state.dashboards.filter(
          (dashboard) => dashboard.id !== action.dashboardId,
        ),
      };
    case "widget/add":
      return {
        ...state,
        dashboards: replaceById(
          state.dashboards,
          action.dashboardId,
          (dashboard) => ({
            ...dashboard,
            widgets: [...dashboard.widgets, action.widget],
            updatedAt: action.updatedAt,
          }),
        ),
      };
    case "widget/update":
      return {
        ...state,
        dashboards: replaceById(
          state.dashboards,
          action.dashboardId,
          (dashboard) => ({
            ...dashboard,
            widgets: replaceById(
              dashboard.widgets,
              action.widgetId,
              (widget) => ({
                ...widget,
                ...action.patch,
                id: widget.id,
              }),
            ),
            updatedAt: action.updatedAt,
          }),
        ),
      };
    case "widget/remove":
      return {
        ...state,
        dashboards: replaceById(
          state.dashboards,
          action.dashboardId,
          (dashboard) => ({
            ...dashboard,
            widgets: dashboard.widgets.filter(
              (widget) => widget.id !== action.widgetId,
            ),
            updatedAt: action.updatedAt,
          }),
        ),
      };
    case "widget/layouts": {
      const layouts = new Map(
        action.updates.map((update) => [update.id, update.layout]),
      );
      return {
        ...state,
        dashboards: replaceById(
          state.dashboards,
          action.dashboardId,
          (dashboard) => ({
            ...dashboard,
            widgets: dashboard.widgets.map((widget) => {
              const layout = layouts.get(widget.id);
              return layout
                ? { ...widget, layout: { ...widget.layout, ...layout } }
                : widget;
            }),
            updatedAt: action.updatedAt,
          }),
        ),
      };
    }
    case "annotation/add":
      return {
        ...state,
        annotations: [...state.annotations, action.annotation],
      };
    case "annotation/update":
      return {
        ...state,
        annotations: replaceById(
          state.annotations,
          action.annotationId,
          (annotation) => ({
            ...annotation,
            ...action.patch,
            id: annotation.id,
            createdAt: annotation.createdAt,
            updatedAt: action.updatedAt,
          }),
        ),
      };
    case "annotation/delete":
      return {
        ...state,
        annotations: state.annotations.filter(
          (annotation) => annotation.id !== action.annotationId,
        ),
      };
    case "review/upsert": {
      const exists = state.weeklyReviews.some(
        (review) => review.id === action.review.id,
      );
      return {
        ...state,
        weeklyReviews: exists
          ? replaceById(
              state.weeklyReviews,
              action.review.id,
              () => action.review,
            )
          : [...state.weeklyReviews, action.review],
      };
    }
    case "experiment/add":
      return {
        ...state,
        experiments: [...state.experiments, action.experiment],
      };
    case "experiment/update":
      return {
        ...state,
        experiments: replaceById(
          state.experiments,
          action.experimentId,
          (experiment) => ({
            ...experiment,
            ...action.patch,
            id: experiment.id,
            createdAt: experiment.createdAt,
            updatedAt: action.updatedAt,
          }),
        ),
      };
    case "slo/add":
      return { ...state, slos: [...state.slos, action.slo] };
    case "slo/update":
      return {
        ...state,
        slos: replaceById(state.slos, action.sloId, (slo) => ({
          ...slo,
          ...action.patch,
          id: slo.id,
          createdAt: slo.createdAt,
          updatedAt: action.updatedAt,
        })),
      };
    case "slo/delete":
      return {
        ...state,
        slos: state.slos.filter((slo) => slo.id !== action.sloId),
      };
    case "preferences/update":
      return {
        ...state,
        preferences: { ...state.preferences, ...action.patch },
      };
    case "ai-audit/add":
      return {
        ...state,
        aiAuditLog: [action.event, ...state.aiAuditLog].slice(0, 200),
      };
  }
}
