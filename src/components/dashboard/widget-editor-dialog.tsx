"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { WIDGET_DEFINITIONS, WIDGET_REGISTRY } from "@/components/dashboard/widget-registry";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type {
  Aggregation,
  Dashboard,
  DashboardWidget,
  TimeRange,
  Tracker,
  WidgetType,
} from "@/lib/domain";
import { cn, titleCase } from "@/lib/utils";

export function WidgetEditorDialog({
  open,
  onClose,
  dashboard,
  widgetId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  dashboard: Dashboard;
  widgetId?: string;
  onSaved?: (message: string) => void;
}) {
  const { state, addWidget, updateWidget } = useApp();
  const existing = dashboard.widgets.find((widget) => widget.id === widgetId);
  const trackers = state.trackers.filter((tracker) => !tracker.archived);
  const firstTracker = trackers[0];
  const initialType = existing?.type ?? "stat";
  const initialMeta = WIDGET_REGISTRY[initialType];
  const initialTrackerId = existing?.trackerId ?? firstTracker?.id ?? "";
  const initialTracker = trackers.find(
    (item) => item.id === initialTrackerId,
  );
  const initialSecondaryTrackerId =
    existing?.secondaryTrackerId ??
    trackers.find((item) => item.id !== initialTrackerId)?.id ??
    "";
  const initialSecondaryTracker = trackers.find(
    (item) => item.id === initialSecondaryTrackerId,
  );
  const [type, setType] = useState<WidgetType>(initialType);
  const [title, setTitle] = useState(existing?.title ?? initialMeta.label);
  const [description, setDescription] = useState(
    existing?.description ?? "",
  );
  const [trackerId, setTrackerId] = useState(initialTrackerId);
  const [fieldId, setFieldId] = useState(
    existing?.fieldId ?? initialTracker?.primaryFieldId ?? "",
  );
  const [secondaryTrackerId, setSecondaryTrackerId] = useState(
    initialSecondaryTrackerId,
  );
  const [secondaryFieldId, setSecondaryFieldId] = useState(
    existing?.secondaryFieldId ??
      initialSecondaryTracker?.primaryFieldId ??
      "",
  );
  const [aggregation, setAggregation] = useState<Aggregation>(
    existing?.aggregation ?? defaultAggregation(initialTracker),
  );
  const [range, setRange] = useState<TimeRange | "dashboard">(
    existing?.range ?? "dashboard",
  );
  const [text, setText] = useState(existing?.text ?? "");
  const [width, setWidth] = useState(
    existing?.layout.w ?? initialMeta.defaultSize.w,
  );
  const [height, setHeight] = useState(
    existing?.layout.h ?? initialMeta.defaultSize.h,
  );
  const [error, setError] = useState<string | null>(null);
  const tracker = trackers.find((item) => item.id === trackerId);
  const secondaryTracker = trackers.find(
    (item) => item.id === secondaryTrackerId,
  );
  const catalogItem = WIDGET_REGISTRY[type];

  function changeType(nextType: WidgetType) {
    const meta = WIDGET_REGISTRY[nextType];
    setType(nextType);
    setTitle(meta.label);
    setWidth(meta.defaultSize.w);
    setHeight(meta.defaultSize.h);
  }

  function changeTracker(nextTrackerId: string) {
    const nextTracker = trackers.find((item) => item.id === nextTrackerId);
    setTrackerId(nextTrackerId);
    setFieldId(nextTracker?.primaryFieldId ?? "");
    setAggregation(defaultAggregation(nextTracker));
  }

  function changeSecondaryTracker(nextTrackerId: string) {
    const nextTracker = trackers.find((item) => item.id === nextTrackerId);
    setSecondaryTrackerId(nextTrackerId);
    setSecondaryFieldId(nextTracker?.primaryFieldId ?? "");
  }

  function submit() {
    if (!title.trim()) {
      setError("Give the widget a title.");
      return;
    }
    if (catalogItem.tracker === "required" && !tracker) {
      setError("Choose a tracker for this widget.");
      return;
    }
    if (
      catalogItem.secondaryTracker === "required" &&
      (!tracker || !secondaryTracker)
    ) {
      setError("Choose two trackers for a correlation.");
      return;
    }

    const maxY = dashboard.widgets.reduce(
      (maximum, widget) =>
        Math.max(maximum, widget.layout.y + widget.layout.h),
      0,
    );
    const patch = {
      type,
      title: title.trim(),
      description: description.trim() || undefined,
      trackerId: catalogItem.tracker === "none" ? undefined : trackerId || undefined,
      fieldId: catalogItem.tracker === "none" ? undefined : fieldId || undefined,
      secondaryTrackerId:
        catalogItem.secondaryTracker !== "none"
          ? secondaryTrackerId || undefined
          : undefined,
      secondaryFieldId:
        catalogItem.secondaryField ? secondaryFieldId || undefined : undefined,
      aggregation,
      range: range === "dashboard" ? undefined : range,
      text: type === "note" ? text.trim() : undefined,
      showGoal: type !== "note" && type !== "insight",
    } satisfies Partial<DashboardWidget>;

    if (existing) {
      updateWidget(dashboard.id, existing.id, {
        ...patch,
        layout: {
          ...existing.layout,
          w: width,
          h: height,
        },
      });
      onSaved?.(`${title.trim()} updated`);
    } else {
      addWidget(dashboard.id, {
        ...patch,
        type,
        title: title.trim(),
        showGoal: patch.showGoal ?? true,
        layout: {
          x: 0,
          y: maxY,
          w: width,
          h: height,
          minW: Math.min(width, 3),
          minH: Math.min(height, 2),
        },
      });
      onSaved?.(`${title.trim()} added`);
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? "Configure widget" : "Add a widget"}
      description={
        existing
          ? "Change what this panel asks, how it summarizes the data, or how much space it uses."
          : "Choose the question first. The visualization remains editable after it lands on the GridStack canvas."
      }
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            {existing ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Plus className="size-4" aria-hidden="true" />
            )}
            {existing ? "Save changes" : "Add widget"}
          </Button>
        </>
      }
    >
      <div className="grid gap-7 lg:grid-cols-[0.88fr_1.12fr]">
        <section>
          <p className="field-label">Widget type</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {WIDGET_DEFINITIONS.map((item) => {
              const Icon = item.icon;
              const selected = item.type === type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => changeType(item.type)}
                  className={cn(
                    "flex min-h-[5.5rem] cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                    selected
                      ? "border-[var(--ink)] bg-[var(--paper-raised)]"
                      : "border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--paper-raised)]",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      selected
                        ? "bg-[var(--ink)] text-[var(--accent)]"
                        : "bg-[var(--paper-raised)] text-[var(--ink-muted)]",
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--ink)]">
                      {item.label}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--ink-faint)]">
                      {item.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-5">
          <div>
            <label className="field-label" htmlFor="widget-title">
              Title
            </label>
            <input
              data-autofocus
              id="widget-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="form-input mt-2"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="widget-description">
              Helper text <span className="font-normal">(optional)</span>
            </label>
            <input
              id="widget-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="form-input mt-2"
              placeholder="Explain what is being summarized."
            />
          </div>

          {catalogItem.tracker === "none" ? (
            <div>
              <label className="field-label" htmlFor="widget-note">
                Note
              </label>
              <textarea
                id="widget-note"
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="form-input mt-2 min-h-36 resize-y py-3"
                placeholder="Add a question, intention, or section narrative."
              />
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="widget-tracker">
                    Tracker
                  </label>
                  <select
                    id="widget-tracker"
                    value={trackerId}
                    onChange={(event) => changeTracker(event.target.value)}
                    className="form-input mt-2"
                  >
                    {catalogItem.tracker === "optional" ? (
                      <option value="">All trackers</option>
                    ) : null}
                    {trackers.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="widget-field">
                    Field
                  </label>
                  <select
                    id="widget-field"
                    value={fieldId}
                    onChange={(event) => setFieldId(event.target.value)}
                    className="form-input mt-2"
                    disabled={!tracker}
                  >
                    {tracker?.fields.map((field) => (
                      <option key={field.id} value={field.id}>
                        {field.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {catalogItem.secondaryTracker !== "none" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      className="field-label"
                      htmlFor="widget-secondary-tracker"
                    >
                      Compare with
                    </label>
                    <select
                      id="widget-secondary-tracker"
                      value={secondaryTrackerId}
                      onChange={(event) =>
                        changeSecondaryTracker(event.target.value)
                      }
                      className="form-input mt-2"
                    >
                      {trackers
                        .filter((item) => item.id !== trackerId)
                        .map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  {catalogItem.secondaryField ? (
                    <div>
                      <label
                        className="field-label"
                        htmlFor="widget-secondary-field"
                      >
                        Comparison field
                      </label>
                      <select
                        id="widget-secondary-field"
                        value={secondaryFieldId}
                        onChange={(event) =>
                          setSecondaryFieldId(event.target.value)
                        }
                        className="form-input mt-2"
                      >
                        {secondaryTracker?.fields.map((field) => (
                          <option key={field.id} value={field.id}>
                            {field.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {catalogItem.requiresAggregation || catalogItem.requiresRange ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {catalogItem.requiresAggregation ? (
                    <div>
                      <label
                        className="field-label"
                        htmlFor="widget-aggregation"
                      >
                        Aggregation
                      </label>
                      <select
                        id="widget-aggregation"
                        value={aggregation}
                        onChange={(event) =>
                          setAggregation(event.target.value as Aggregation)
                        }
                        className="form-input mt-2"
                      >
                        {["sum", "average", "count", "completion", "latest"].map(
                          (item) => (
                            <option key={item} value={item}>
                              {titleCase(item)}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                  ) : null}
                  {catalogItem.requiresRange ? (
                    <div>
                      <label className="field-label" htmlFor="widget-range">
                        Time range
                      </label>
                      <select
                        id="widget-range"
                        value={range}
                        onChange={(event) =>
                          setRange(event.target.value as TimeRange | "dashboard")
                        }
                        className="form-input mt-2"
                      >
                        <option value="dashboard">Use dashboard range</option>
                        <option value="7d">7 days</option>
                        <option value="30d">30 days</option>
                        <option value="90d">90 days</option>
                        <option value="year">This year</option>
                        <option value="all">All time</option>
                      </select>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="widget-width">
                Width · {width}/12 columns
              </label>
              <input
                id="widget-width"
                type="range"
                min={2}
                max={12}
                value={width}
                onChange={(event) => setWidth(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--ink)]"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="widget-height">
                Height · {height} rows
              </label>
              <input
                id="widget-height"
                type="range"
                min={2}
                max={10}
                value={height}
                onChange={(event) => setHeight(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--ink)]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {title || catalogItem.label}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-faint)]">
                  {catalogItem.description}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs text-[var(--ink-faint)]">
                {width}×{height}
              </span>
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-sm font-medium text-[var(--danger)]">
              {error}
            </p>
          ) : null}
        </section>
      </div>
    </Modal>
  );
}

function defaultAggregation(tracker?: Tracker): Aggregation {
  if (tracker?.kind === "rating") {
    return "average";
  }
  if (tracker?.kind === "habit" || tracker?.kind === "checklist") {
    return "completion";
  }
  return "sum";
}
