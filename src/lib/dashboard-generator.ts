import { z } from "zod";

import {
  dashboardWidgetSchema,
  timeRangeSchema,
  trackerSchema,
  type DashboardDraft,
  type Tracker,
  type WidgetType,
} from "@/lib/domain";
import { createId } from "@/lib/utils";

export const generatedWidgetSchema = dashboardWidgetSchema.omit({
  schemaVersion: true,
  id: true,
});

export const generatedDashboardPlanSchema = z.object({
  title: z.string().min(1).max(80),
  description: z.string().min(1).max(240),
  category: z.string().min(1).max(40),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  defaultRange: timeRangeSchema,
  widgets: z.array(generatedWidgetSchema).max(16),
  reasons: z.array(z.string().min(1).max(180)).min(1).max(8),
});
export type GeneratedDashboardPlan = z.infer<
  typeof generatedDashboardPlanSchema
>;

export const dashboardGenerationRequestSchema = z.object({
  prompt: z.string().trim().min(3).max(1_000),
  trackers: z.array(trackerSchema).min(1).max(50),
});

function preferredWidgetType(tracker: Tracker): WidgetType {
  switch (tracker.kind) {
    case "habit":
    case "checklist":
      return "heatmap";
    case "journal":
      return "recent_entries";
    case "milestone":
      return "progress";
    case "duration":
    case "quantity":
    case "rating":
      return "trend";
  }
}

function primaryStatType(tracker: Tracker): WidgetType {
  if (tracker.kind === "habit") {
    return "streak";
  }
  if (tracker.kind === "checklist" || tracker.kind === "milestone") {
    return "progress";
  }
  return "stat";
}

function inferRange(prompt: string): GeneratedDashboardPlan["defaultRange"] {
  if (/\b(year|annual|12 months)\b/.test(prompt)) {
    return "year";
  }
  if (/\b(90 days|quarter|quarterly)\b/.test(prompt)) {
    return "90d";
  }
  if (/\b(week|weekly|7 days)\b/.test(prompt)) {
    return "7d";
  }
  if (/\b(all time|lifetime|since i started)\b/.test(prompt)) {
    return "all";
  }
  return "30d";
}

function selectTrackers(prompt: string, trackers: Tracker[]): Tracker[] {
  const normalized = prompt.toLowerCase();
  const explicit = trackers.filter((tracker) => {
    const candidates = [
      tracker.name,
      tracker.category,
      tracker.kind,
      ...tracker.fields.map((field) => field.label),
    ];
    return candidates.some((candidate) =>
      normalized.includes(candidate.toLowerCase()),
    );
  });

  if (explicit.length) {
    return explicit.slice(0, 8);
  }

  const requestedCategory = trackers.find((tracker) =>
    normalized.includes(tracker.category.toLowerCase()),
  )?.category;
  if (requestedCategory) {
    return trackers
      .filter((tracker) => tracker.category === requestedCategory)
      .slice(0, 8);
  }

  return trackers.slice(0, /\b(detailed|complete|everything|whole life)\b/.test(normalized) ? 7 : 4);
}

function layoutForIndex(
  index: number,
  width = 6,
  height = 4,
  startY = 2,
) {
  const columnsPerRow = Math.max(1, Math.floor(12 / width));
  return {
    x: (index % columnsPerRow) * width,
    y: startY + Math.floor(index / columnsPerRow) * height,
    w: width,
    h: height,
    minW: Math.min(width, 4),
    minH: Math.min(height, 3),
  };
}

export function generateDashboardLocally(
  prompt: string,
  trackers: Tracker[],
): GeneratedDashboardPlan {
  const normalized = prompt.toLowerCase();
  const selected = selectTrackers(normalized, trackers);
  const defaultRange = inferRange(normalized);
  const widgets: GeneratedDashboardPlan["widgets"] = [];
  const topTrackers = selected.slice(0, 4);

  topTrackers.forEach((tracker, index) => {
    widgets.push({
      type: primaryStatType(tracker),
      title:
        tracker.kind === "habit"
          ? `${tracker.name} rhythm`
          : tracker.kind === "checklist"
            ? `${tracker.name} progress`
            : tracker.name,
      trackerId: tracker.id,
      fieldId: tracker.primaryFieldId,
      aggregation:
        tracker.kind === "rating"
          ? "average"
          : tracker.kind === "habit" || tracker.kind === "checklist"
            ? "completion"
            : "sum",
      range: defaultRange,
      showGoal: true,
      layout: {
        x: index * 3,
        y: 0,
        w: 3,
        h: 2,
        minW: 2,
        minH: 2,
      },
    });
  });

  selected.forEach((tracker, index) => {
    const type = preferredWidgetType(tracker);
    widgets.push({
      type,
      title:
        type === "heatmap"
          ? `${tracker.name} consistency`
          : type === "recent_entries"
            ? `${tracker.name} entries`
            : `${tracker.name} over time`,
      trackerId: tracker.id,
      fieldId: tracker.primaryFieldId,
      aggregation:
        tracker.kind === "rating"
          ? "average"
          : tracker.kind === "habit" || tracker.kind === "checklist"
            ? "completion"
            : "sum",
      range:
        type === "heatmap" && defaultRange === "7d" ? "90d" : defaultRange,
      showGoal: true,
      layout: layoutForIndex(index),
    });
  });

  const wantsCorrelation =
    /\b(correlat|relationship|compare|affect|influence)\b/.test(normalized);
  if ((wantsCorrelation || /\binsight|pattern\b/.test(normalized)) && selected.length >= 2) {
    const first = selected[0];
    const second = selected[1];
    widgets.push({
      type: "correlation",
      title: `${first.name} and ${second.name}`,
      trackerId: first.id,
      fieldId: first.primaryFieldId,
      secondaryTrackerId: second.id,
      secondaryFieldId: second.primaryFieldId,
      aggregation: "average",
      range: defaultRange === "7d" ? "90d" : defaultRange,
      showGoal: false,
      layout: layoutForIndex(Math.ceil(selected.length / 2), 12, 4, 2 + Math.ceil(selected.length / 2) * 4),
    });
  }

  if (/\b(detailed|complete|everything|whole life|insight)\b/.test(normalized)) {
    widgets.push({
      type: "insight",
      title: "Pattern worth noticing",
      trackerId: selected[0]?.id,
      secondaryTrackerId: selected[1]?.id,
      showGoal: false,
      layout: {
        x: 0,
        y: 2 + Math.ceil(selected.length / 2) * 4 + 4,
        w: 6,
        h: 4,
        minW: 4,
        minH: 3,
      },
    });
    widgets.push({
      type: "recent_entries",
      title: "Recent signals",
      showGoal: false,
      layout: {
        x: 6,
        y: 2 + Math.ceil(selected.length / 2) * 4 + 4,
        w: 6,
        h: 4,
        minW: 4,
        minH: 3,
      },
    });
  }

  const categories = [...new Set(selected.map((tracker) => tracker.category))];
  const title =
    selected.length === 1
      ? `${selected[0].name} dashboard`
      : categories.length === 1
        ? `${categories[0]} pulse`
        : /\b(whole life|everything|all)\b/.test(normalized)
          ? "Whole life pulse"
          : "Personal signal board";

  return generatedDashboardPlanSchema.parse({
    title,
    description:
      selected.length === 1
        ? `A focused view of ${selected[0].name.toLowerCase()}, its direction, and its consistency.`
        : `A low-maintenance dashboard connecting ${selected
            .slice(0, 4)
            .map((tracker) => tracker.name.toLowerCase())
            .join(", ")}${selected.length > 4 ? ", and more" : ""}.`,
    category: categories.length === 1 ? categories[0] : "Personal",
    accent: selected[0]?.color ?? "#c9ff63",
    defaultRange,
    widgets: widgets.slice(0, 16),
    reasons: [
      `Selected ${selected.length} tracker${selected.length === 1 ? "" : "s"} that best match the request.`,
      "Used tracker semantics to choose visualizations instead of exposing a query language.",
      wantsCorrelation
        ? "Included a cross-tracker relationship view because the request asks for comparison."
        : "Prioritized trend and consistency views that remain useful with sparse personal data.",
      "The proposed layout is only a starting point; GridStack keeps every panel draggable and resizable.",
    ],
  });
}

export function validateGeneratedPlanReferences(
  plan: GeneratedDashboardPlan,
  trackers: Tracker[],
): GeneratedDashboardPlan {
  const trackerById = new Map(trackers.map((tracker) => [tracker.id, tracker]));
  const widgets = plan.widgets.filter((widget) => {
    if (!widget.trackerId) {
      return ["recent_entries", "insight", "note"].includes(widget.type);
    }
    const tracker = trackerById.get(widget.trackerId);
    if (!tracker) {
      return false;
    }
    if (
      widget.fieldId &&
      !tracker.fields.some((field) => field.id === widget.fieldId)
    ) {
      return false;
    }
    if (widget.type === "correlation") {
      const secondary = widget.secondaryTrackerId
        ? trackerById.get(widget.secondaryTrackerId)
        : undefined;
      return Boolean(
        secondary &&
          (!widget.secondaryFieldId ||
            secondary.fields.some(
              (field) => field.id === widget.secondaryFieldId,
            )),
      );
    }
    return true;
  });

  return generatedDashboardPlanSchema.parse({
    ...plan,
    widgets,
  });
}

export function materializeDashboardPlan(
  plan: GeneratedDashboardPlan,
): DashboardDraft {
  return {
    title: plan.title,
    description: plan.description,
    category: plan.category,
    accent: plan.accent,
    defaultRange: plan.defaultRange,
    widgets: plan.widgets.map((widget) => ({
      schemaVersion: 2,
      id: createId("widget"),
      ...widget,
    })),
  };
}
