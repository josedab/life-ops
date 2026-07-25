import {
  BarChart3,
  Beaker,
  CalendarClock,
  CalendarDays,
  Flame,
  Gauge,
  GitCompareArrows,
  Lightbulb,
  LineChart,
  List,
  ListChecks,
  NotebookPen,
  PieChart,
  Scale,
  ShieldAlert,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType } from "react";

import { BarsWidget } from "@/components/dashboard/widgets/bars-widget";
import { BaselineWidget } from "@/components/dashboard/widgets/baseline-widget";
import { ChecklistWidget } from "@/components/dashboard/widgets/checklist-widget";
import { CorrelationWidget } from "@/components/dashboard/widgets/correlation-widget";
import { DataQualityWidget } from "@/components/dashboard/widgets/data-quality-widget";
import { DayOfWeekWidget } from "@/components/dashboard/widgets/day-of-week-widget";
import { DistributionWidget } from "@/components/dashboard/widgets/distribution-widget";
import { ExperimentWidget } from "@/components/dashboard/widgets/experiment-widget";
import { HeatmapWidget } from "@/components/dashboard/widgets/heatmap-widget";
import { InsightWidget } from "@/components/dashboard/widgets/insight-widget";
import { NoteWidget } from "@/components/dashboard/widgets/note-widget";
import { ProgressWidget } from "@/components/dashboard/widgets/progress-widget";
import { RecentEntriesWidget } from "@/components/dashboard/widgets/recent-entries-widget";
import { SloWidget } from "@/components/dashboard/widgets/slo-widget";
import { StatWidget } from "@/components/dashboard/widgets/stat-widget";
import { StreakWidget } from "@/components/dashboard/widgets/streak-widget";
import { TrendWidget } from "@/components/dashboard/widgets/trend-widget";
import type { DashboardWidget, WidgetType } from "@/lib/domain";

/**
 * Whether a widget type needs a tracker (or secondary tracker) selected:
 * - "required": the widget cannot render useful content without one.
 * - "optional": the widget still functions when none is chosen (e.g. it
 *   falls back to "all trackers" or the most relevant match).
 * - "none": the widget type does not use a tracker at all.
 */
export type WidgetTrackerRequirement = "required" | "optional" | "none";

export type WidgetDefinition = {
  type: WidgetType;
  label: string;
  description: string;
  icon: LucideIcon;
  defaultSize: { w: number; h: number };
  tracker: WidgetTrackerRequirement;
  secondaryTracker: WidgetTrackerRequirement;
  /** Whether a secondary field picker should be shown alongside the secondary tracker. */
  secondaryField: boolean;
  requiresAggregation: boolean;
  requiresRange: boolean;
  Renderer: ComponentType<{ widget: DashboardWidget }>;
};

/**
 * Single source of truth for dashboard widget metadata and rendering. Every
 * `WidgetType` must have exactly one entry here; the `Record` type below
 * makes a missing entry a compile-time error.
 */
export const WIDGET_REGISTRY: Record<WidgetType, WidgetDefinition> = {
  stat: {
    type: "stat",
    label: "Single stat",
    description: "One number with a compact trend.",
    icon: Gauge,
    defaultSize: { w: 3, h: 2 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: true,
    requiresRange: true,
    Renderer: StatWidget,
  },
  streak: {
    type: "streak",
    label: "Streak",
    description: "Current and best consecutive rhythm.",
    icon: Flame,
    defaultSize: { w: 3, h: 2 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: StreakWidget,
  },
  trend: {
    type: "trend",
    label: "Trend",
    description: "A metric moving through time.",
    icon: LineChart,
    defaultSize: { w: 6, h: 4 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: true,
    requiresRange: true,
    Renderer: TrendWidget,
  },
  bars: {
    type: "bars",
    label: "Bar totals",
    description: "Compare discrete daily values.",
    icon: BarChart3,
    defaultSize: { w: 6, h: 4 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: true,
    requiresRange: true,
    Renderer: BarsWidget,
  },
  heatmap: {
    type: "heatmap",
    label: "Consistency map",
    description: "See rhythms across many days.",
    icon: CalendarDays,
    defaultSize: { w: 5, h: 4 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: HeatmapWidget,
  },
  progress: {
    type: "progress",
    label: "Goal progress",
    description: "Current value against a target.",
    icon: Gauge,
    defaultSize: { w: 4, h: 3 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: true,
    requiresRange: true,
    Renderer: ProgressWidget,
  },
  distribution: {
    type: "distribution",
    label: "Distribution",
    description: "How values cluster across a range.",
    icon: PieChart,
    defaultSize: { w: 6, h: 4 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: true,
    requiresRange: true,
    Renderer: DistributionWidget,
  },
  recent_entries: {
    type: "recent_entries",
    label: "Recent entries",
    description: "A chronological signal feed.",
    icon: List,
    defaultSize: { w: 6, h: 4 },
    tracker: "optional",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: RecentEntriesWidget,
  },
  checklist: {
    type: "checklist",
    label: "Checklist",
    description: "Latest state of a repeated routine.",
    icon: ListChecks,
    defaultSize: { w: 4, h: 4 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: ChecklistWidget,
  },
  insight: {
    type: "insight",
    label: "Insight",
    description: "A plain-language cross-signal note.",
    icon: Lightbulb,
    defaultSize: { w: 6, h: 4 },
    tracker: "optional",
    secondaryTracker: "optional",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: InsightWidget,
  },
  correlation: {
    type: "correlation",
    label: "Correlation",
    description: "Explore two signals together.",
    icon: GitCompareArrows,
    defaultSize: { w: 7, h: 4 },
    tracker: "required",
    secondaryTracker: "required",
    secondaryField: true,
    requiresAggregation: true,
    requiresRange: true,
    Renderer: CorrelationWidget,
  },
  note: {
    type: "note",
    label: "Text note",
    description: "Add context or a section narrative.",
    icon: NotebookPen,
    defaultSize: { w: 5, h: 3 },
    tracker: "none",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: NoteWidget,
  },
  baseline: {
    type: "baseline",
    label: "Personal baseline",
    description: "Compare recent values with a rolling personal baseline.",
    icon: Scale,
    defaultSize: { w: 4, h: 3 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: true,
    Renderer: BaselineWidget,
  },
  day_of_week: {
    type: "day_of_week",
    label: "Day-of-week pattern",
    description: "See which weekdays run higher or lower.",
    icon: CalendarClock,
    defaultSize: { w: 6, h: 4 },
    tracker: "required",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: true,
    Renderer: DayOfWeekWidget,
  },
  slo: {
    type: "slo",
    label: "Personal SLO",
    description: "Track a reliability target and its error budget.",
    icon: Target,
    defaultSize: { w: 4, h: 3 },
    tracker: "optional",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: SloWidget,
  },
  experiment: {
    type: "experiment",
    label: "Experiment outcome",
    description: "See the pre-registered result of a personal experiment.",
    icon: Beaker,
    defaultSize: { w: 5, h: 3 },
    tracker: "optional",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: ExperimentWidget,
  },
  data_quality: {
    type: "data_quality",
    label: "Data quality",
    description: "Surface duplicate, stale, or out-of-range entries.",
    icon: ShieldAlert,
    defaultSize: { w: 5, h: 3 },
    tracker: "optional",
    secondaryTracker: "none",
    secondaryField: false,
    requiresAggregation: false,
    requiresRange: false,
    Renderer: DataQualityWidget,
  },
};

export const WIDGET_DEFINITIONS: WidgetDefinition[] =
  Object.values(WIDGET_REGISTRY);
