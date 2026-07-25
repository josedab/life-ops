import { z } from "zod";

import type {
  Aggregation,
  TimeRange,
  Tracker,
  WidgetDraft,
  WidgetType,
} from "@/domain";
import { generatedWidgetSchema } from "@/lib/dashboard-generator";

export const widgetQueryPlanSchema = z.object({
  widget: generatedWidgetSchema,
  explanation: z.string().min(1).max(240),
});
export type WidgetQueryPlan = z.infer<typeof widgetQueryPlanSchema>;

export const widgetQueryRequestSchema = z.object({
  prompt: z.string().trim().min(3).max(1_000),
  trackers: z.array(z.any()).min(1).max(50),
});

function inferType(prompt: string): WidgetType {
  if (/\b(correlat|relationship|compare .* with|versus|vs)\b/.test(prompt)) {
    return "correlation";
  }
  if (/\b(heatmap|calendar|consistency)\b/.test(prompt)) {
    return "heatmap";
  }
  if (/\b(streak|consecutive)\b/.test(prompt)) {
    return "streak";
  }
  if (/\b(distribution|histogram|spread)\b/.test(prompt)) {
    return "distribution";
  }
  if (/\b(progress|goal|target)\b/.test(prompt)) {
    return "progress";
  }
  if (/\b(bar|totals?|compare days)\b/.test(prompt)) {
    return "bars";
  }
  if (/\b(latest|current|single|stat)\b/.test(prompt)) {
    return "stat";
  }
  return "trend";
}

function inferRange(prompt: string): TimeRange | undefined {
  if (/\bweek|7 days\b/.test(prompt)) {
    return "7d";
  }
  if (/\bquarter|90 days\b/.test(prompt)) {
    return "90d";
  }
  if (/\byear|annual\b/.test(prompt)) {
    return "year";
  }
  if (/\ball time|lifetime\b/.test(prompt)) {
    return "all";
  }
  if (/\bmonth|30 days\b/.test(prompt)) {
    return "30d";
  }
  return undefined;
}

function inferAggregation(
  prompt: string,
  tracker: Tracker,
): Aggregation {
  if (/\baverage|mean\b/.test(prompt)) {
    return "average";
  }
  if (/\bcount|how many|frequency\b/.test(prompt)) {
    return "count";
  }
  if (/\blatest|current\b/.test(prompt)) {
    return "latest";
  }
  if (tracker.kind === "rating") {
    return "average";
  }
  if (tracker.kind === "habit" || tracker.kind === "checklist") {
    return "completion";
  }
  return "sum";
}

function findTrackers(prompt: string, trackers: Tracker[]): Tracker[] {
  const matches = trackers.filter((tracker) =>
    [
      tracker.name,
      tracker.category,
      ...tracker.fields.map((field) => field.label),
    ].some((candidate) => prompt.includes(candidate.toLowerCase())),
  );
  return matches.length ? matches : trackers;
}

function defaultLayout(type: WidgetType): WidgetDraft["layout"] {
  if (type === "stat" || type === "streak") {
    return { x: 0, y: 0, w: 4, h: 2, minW: 2, minH: 2 };
  }
  if (type === "progress") {
    return { x: 0, y: 0, w: 4, h: 3, minW: 3, minH: 2 };
  }
  return { x: 0, y: 0, w: 6, h: 4, minW: 4, minH: 3 };
}

export function planWidgetQuery(
  prompt: string,
  trackers: Tracker[],
): WidgetQueryPlan {
  const normalized = prompt.toLowerCase();
  const selected = findTrackers(normalized, trackers);
  const primary = selected[0];
  if (!primary) {
    throw new Error("At least one tracker is required");
  }
  const type = inferType(normalized);
  const secondary =
    type === "correlation"
      ? selected.find((tracker) => tracker.id !== primary.id) ??
        trackers.find((tracker) => tracker.id !== primary.id)
      : undefined;
  const title =
    type === "correlation" && secondary
      ? `${primary.name} and ${secondary.name}`
      : type === "heatmap"
        ? `${primary.name} consistency`
        : type === "progress"
          ? `${primary.name} goal progress`
          : `${primary.name} ${type === "stat" ? "summary" : "over time"}`;
  return widgetQueryPlanSchema.parse({
    widget: {
      type,
      title,
      trackerId: primary.id,
      fieldId: primary.primaryFieldId,
      secondaryTrackerId: secondary?.id,
      secondaryFieldId: secondary?.primaryFieldId,
      aggregation: inferAggregation(normalized, primary),
      range: inferRange(normalized),
      showGoal: type === "progress" || /\bgoal|target\b/.test(normalized),
      layout: defaultLayout(type),
    },
    explanation:
      type === "correlation"
        ? `Compare paired days for ${primary.name} and ${secondary?.name ?? "another tracker"}, with evidence thresholds applied before a coefficient is shown.`
        : `Use ${title.toLowerCase()} with ${inferAggregation(normalized, primary)} aggregation${inferRange(normalized) ? ` over ${inferRange(normalized)}` : ""}.`,
  });
}
