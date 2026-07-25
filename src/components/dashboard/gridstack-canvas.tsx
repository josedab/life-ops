"use client";

import {
  GridStack,
  type ComponentMap,
  type GridStackHandle,
  type GridStackOptions,
  type GridStackWidget,
} from "gridstack/dist/react";
import { useEffect, useMemo, useRef } from "react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { WidgetCard } from "@/components/dashboard/widget-card";
import type { WidgetLayout } from "@/lib/domain";

function GridWidgetAdapter(props: Record<string, unknown>) {
  return <WidgetCard widgetId={String(props.widgetId ?? "")} />;
}

const COMPONENTS: ComponentMap = {
  LifeWidget: GridWidgetAdapter,
};

export default function GridStackCanvas({
  onLayoutChange,
}: {
  onLayoutChange?: (
    updates: Array<{ id: string; layout: Partial<WidgetLayout> }>,
  ) => void;
}) {
  const { dashboard, editable } = useDashboardGrid();
  const gridRef = useRef<GridStackHandle>(null);
  const children = useMemo<GridStackWidget[]>(
    () =>
      dashboard.widgets.map((widget) => ({
        id: widget.id,
        x: widget.layout.x,
        y: widget.layout.y,
        w: widget.layout.w,
        h: widget.layout.h,
        minW: widget.layout.minW,
        minH: widget.layout.minH,
        maxW: widget.layout.maxW,
        maxH: widget.layout.maxH,
        component: "LifeWidget",
        props: { widgetId: widget.id },
        class: "lifeops-grid-item",
      })),
    [dashboard.widgets],
  );
  const options = useMemo<GridStackOptions>(
    () => ({
      column: 12,
      cellHeight: 72,
      margin: 12,
      animate: true,
      float: false,
      disableDrag: !editable,
      disableResize: !editable,
      alwaysShowResizeHandle: "mobile",
      draggable: {
        handle: ".widget-drag-handle",
        cancel: "input,textarea,button,select,option,.widget-action",
      },
      resizable: {
        handles: "e,se,s,sw,w",
      },
      columnOpts: {
        breakpoints: [
          { w: 1_400, c: 12, layout: "moveScale" },
          { w: 1_000, c: 6, layout: "moveScale" },
          { w: 640, c: 1, layout: "list" },
        ],
        layout: "moveScale",
      },
      children,
    }),
    [children, editable],
  );
  const structureKey = dashboard.widgets.map((widget) => widget.id).join(":");
  const layoutSignature = dashboard.widgets
    .map(
      (widget) =>
        `${widget.id}:${widget.layout.x}:${widget.layout.y}:${widget.layout.w}:${widget.layout.h}`,
    )
    .join("|");

  useEffect(() => {
    const grid = gridRef.current?.getGrid();
    if (!grid) {
      return;
    }
    grid.enableMove(editable);
    grid.enableResize(editable);
  }, [editable]);

  useEffect(() => {
    const grid = gridRef.current?.getGrid();
    if (!grid) {
      return;
    }
    grid.load(children);
  }, [children, layoutSignature]);

  function persistLargestLayout() {
    if (!onLayoutChange) {
      return;
    }
    const saved = gridRef.current
      ?.getGrid()
      ?.save(false, false, undefined, 12);
    if (!Array.isArray(saved)) {
      return;
    }
    const existingById = new Map(
      dashboard.widgets.map((widget) => [widget.id, widget.layout]),
    );
    onLayoutChange(
      saved
        .filter((item) => item.id)
        .map((item) => {
          const id = String(item.id);
          const existing = existingById.get(id);
          return {
            id,
            layout: {
              x: item.x ?? existing?.x ?? 0,
              y: item.y ?? existing?.y ?? 0,
              w: item.w ?? existing?.w ?? 1,
              h: item.h ?? existing?.h ?? 1,
              minW: item.minW ?? existing?.minW,
              minH: item.minH ?? existing?.minH,
              maxW: item.maxW ?? existing?.maxW,
              maxH: item.maxH ?? existing?.maxH,
            },
          };
        }),
    );
  }

  return (
    <GridStack
      key={`${structureKey}:${editable ? "edit" : "view"}`}
      ref={gridRef}
      options={options}
      components={COMPONENTS}
      className={editable ? "grid-stack-editing" : "grid-stack-static"}
      onDragStop={persistLargestLayout}
      onResizeStop={persistLargestLayout}
      emptyContent={
        <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--paper)] p-8 text-center">
          <div>
            <p className="font-display text-2xl text-[var(--ink)]">
              This dashboard has no widgets yet
            </p>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Add a widget or ask the planner for a starting point.
            </p>
          </div>
        </div>
      }
    />
  );
}
