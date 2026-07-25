"use client";

import { GripVertical, Settings2, Trash2 } from "lucide-react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { WidgetRenderer } from "@/components/dashboard/widget-renderer";
import { Button } from "@/components/ui/button";

export function WidgetCard({ widgetId }: { widgetId: string }) {
  const {
    dashboard,
    editable,
    onEditWidget,
    onRemoveWidget,
  } = useDashboardGrid();
  const widget = dashboard.widgets.find((item) => item.id === widgetId);

  if (!widget) {
    return (
      <div className="panel grid h-full place-items-center p-5 text-sm text-[var(--ink-muted)]">
        Widget unavailable
      </div>
    );
  }

  return (
    <article className="panel flex h-full min-h-0 flex-col overflow-hidden">
      <header className="flex min-h-[3.65rem] shrink-0 items-center gap-2 border-b border-[var(--line)] px-4">
        {editable ? (
          <button
            type="button"
            className="widget-drag-handle grid size-9 shrink-0 cursor-grab place-items-center rounded-lg text-[var(--ink-faint)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)] active:cursor-grabbing"
            aria-label={`Drag ${widget.title}`}
            title="Drag to move"
          >
            <GripVertical className="size-4" aria-hidden="true" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-[var(--ink)]">
            {widget.title}
          </h2>
          {widget.description ? (
            <p className="mt-0.5 truncate text-[0.68rem] text-[var(--ink-faint)]">
              {widget.description}
            </p>
          ) : null}
        </div>
        {editable ? (
          <div className="widget-action flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              onClick={() => onEditWidget?.(widget.id)}
              aria-label={`Configure ${widget.title}`}
            >
              <Settings2 className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 hover:text-[var(--danger)]"
              onClick={() => onRemoveWidget?.(widget.id)}
              aria-label={`Remove ${widget.title}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </header>
      <div className="min-h-0 flex-1">
        <WidgetRenderer widget={widget} />
      </div>
    </article>
  );
}
