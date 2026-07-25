"use client";

import {
  ArrowLeft,
  Check,
  ExternalLink,
  Grid2X2,
  Pencil,
  Plus,
  Share2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { useShell } from "@/components/app/app-shell";
import { AIDashboardDialog } from "@/components/dashboard/ai-dashboard-dialog";
import { AIWidgetDialog } from "@/components/dashboard/ai-widget-dialog";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { ShareDashboardDialog } from "@/components/dashboard/share-dashboard-dialog";
import { TimeRangeControl } from "@/components/dashboard/time-range-control";
import { WidgetEditorDialog } from "@/components/dashboard/widget-editor-dialog";
import { Button } from "@/components/ui/button";
import type { TimeRange } from "@/lib/domain";

export function DashboardPage() {
  const params = useParams<{ dashboardId: string }>();
  const {
    state,
    updateDashboard,
    removeWidget,
    updateWidgetLayouts,
  } = useApp();
  const { notify } = useShell();
  const dashboard = state.dashboards.find(
    (item) => item.id === params.dashboardId,
  );
  const [editMode, setEditMode] = useState(false);
  const [range, setRange] = useState<TimeRange>(
    dashboard?.defaultRange ?? "30d",
  );
  const [widgetEditorOpen, setWidgetEditorOpen] = useState(false);
  const [editingWidgetId, setEditingWidgetId] = useState<string | undefined>();
  const [shareOpen, setShareOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [widgetQueryOpen, setWidgetQueryOpen] = useState(false);

  if (!dashboard) {
    return (
      <div className="mx-auto grid min-h-[70dvh] max-w-2xl place-items-center px-6 py-12 text-center">
        <div>
          <p className="eyebrow">Dashboard unavailable</p>
          <h1 className="mt-3 font-display text-4xl text-[var(--ink)]">
            This lens is no longer in your workspace.
          </h1>
          <Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] underline underline-offset-4">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Return to overview
          </Link>
        </div>
      </div>
    );
  }
  const currentDashboard = dashboard;

  function editWidget(widgetId: string) {
    setEditingWidgetId(widgetId);
    setWidgetEditorOpen(true);
  }

  function addWidget() {
    setEditingWidgetId(undefined);
    setWidgetEditorOpen(true);
  }

  function remove(widgetId: string) {
    const widget = currentDashboard.widgets.find(
      (item) => item.id === widgetId,
    );
    if (
      widget &&
      window.confirm(`Remove “${widget.title}” from this dashboard?`)
    ) {
      removeWidget(currentDashboard.id, widgetId);
      notify(`${widget.title} removed`);
    }
  }

  function changeRange(nextRange: TimeRange) {
    setRange(nextRange);
    updateDashboard(currentDashboard.id, { defaultRange: nextRange });
  }

  return (
    <>
      <div className="mx-auto w-full max-w-[1700px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Life overview
        </Link>

        <header className="mt-5 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3">
              <span
                className="size-3 rounded-[0.22rem]"
                style={{ backgroundColor: currentDashboard.accent }}
              />
              <p className="eyebrow">{currentDashboard.category}</p>
            </div>
            <h1 className="mt-3 font-display text-[clamp(2.5rem,5vw,5rem)] leading-[0.96] tracking-[-0.045em] text-[var(--ink)]">
              {currentDashboard.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-muted)]">
              {currentDashboard.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <TimeRangeControl value={range} onChange={changeRange} compact />
            <Button variant="secondary" onClick={() => setAiOpen(true)}>
              <Sparkles className="size-4" aria-hidden="true" />
              AI draft
            </Button>
            <Button variant="secondary" onClick={() => setShareOpen(true)}>
              <Share2 className="size-4" aria-hidden="true" />
              Share
            </Button>
            <Button
              variant={editMode ? "primary" : "secondary"}
              onClick={() => setEditMode((current) => !current)}
            >
              {editMode ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Pencil className="size-4" aria-hidden="true" />
              )}
              {editMode ? "Finish editing" : "Edit layout"}
            </Button>
          </div>
        </header>

        {editMode ? (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--ink)]">
                <Grid2X2 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  GridStack edit mode
                </p>
                <p className="mt-1 text-xs leading-5 text-[var(--ink-muted)]">
                  Drag from the grip, resize from an edge, or use widget
                  settings for keyboard-friendly width and height controls.
                  Layout changes save locally.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => setWidgetQueryOpen(true)}
              >
                <Sparkles className="size-4" aria-hidden="true" />
                Ask for widget
              </Button>
              <Button onClick={addWidget}>
                <Plus className="size-4" aria-hidden="true" />
                Add widget
              </Button>
            </div>
          </div>
        ) : null}

        <section className="mt-4">
          <DashboardGrid
            dashboard={currentDashboard}
            trackers={state.trackers}
            entries={state.entries}
            range={range}
            editable={editMode}
            onEditWidget={editWidget}
            onRemoveWidget={remove}
            onLayoutChange={(updates) =>
              updateWidgetLayouts(currentDashboard.id, updates)
            }
          />
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] py-5 text-xs text-[var(--ink-faint)]">
          <span>
            {currentDashboard.widgets.length} widgets · changes stored on this device
          </span>
          <a
            href="https://gridstackjs.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[var(--ink)]"
          >
            Layout powered by GridStack
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </footer>
      </div>

      {widgetEditorOpen ? (
        <WidgetEditorDialog
          open
          onClose={() => setWidgetEditorOpen(false)}
          dashboard={currentDashboard}
          widgetId={editingWidgetId}
          onSaved={notify}
        />
      ) : null}
      {shareOpen ? (
        <ShareDashboardDialog
          open
          onClose={() => setShareOpen(false)}
          dashboard={currentDashboard}
          trackers={state.trackers}
          entries={state.entries}
          range={range}
          onNotify={notify}
        />
      ) : null}
      {aiOpen ? (
        <AIDashboardDialog
          open
          onClose={() => setAiOpen(false)}
          onCreated={notify}
        />
      ) : null}
      {widgetQueryOpen ? (
        <AIWidgetDialog
          open
          onClose={() => setWidgetQueryOpen(false)}
          dashboardId={currentDashboard.id}
          onCreated={notify}
        />
      ) : null}
    </>
  );
}
