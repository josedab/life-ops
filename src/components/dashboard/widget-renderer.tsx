"use client";

import { WIDGET_REGISTRY } from "@/components/dashboard/widget-registry";
import type { DashboardWidget } from "@/lib/domain";

/**
 * Dispatches a dashboard widget to its registered renderer. The widget
 * catalog (label, icon, sizing, and data requirements) and each widget's
 * implementation live in `widget-registry.ts` and `dashboard/widgets/`.
 */
export function WidgetRenderer({ widget }: { widget: DashboardWidget }) {
  const { Renderer } = WIDGET_REGISTRY[widget.type];
  return <Renderer widget={widget} />;
}
