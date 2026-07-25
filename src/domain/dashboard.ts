import { z } from "zod";

import { timeRangeSchema } from "@/domain/common";

export const widgetTypeSchema = z.enum([
  "stat",
  "streak",
  "trend",
  "bars",
  "heatmap",
  "progress",
  "distribution",
  "recent_entries",
  "checklist",
  "insight",
  "correlation",
  "note",
  "baseline",
  "day_of_week",
  "slo",
  "experiment",
  "data_quality",
]);
export type WidgetType = z.infer<typeof widgetTypeSchema>;

export const aggregationSchema = z.enum([
  "sum",
  "average",
  "count",
  "completion",
  "latest",
]);
export type Aggregation = z.infer<typeof aggregationSchema>;

export const widgetLayoutSchema = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().min(1).max(12),
  h: z.number().int().min(1).max(20),
  minW: z.number().int().min(1).max(12).optional(),
  minH: z.number().int().min(1).max(20).optional(),
  maxW: z.number().int().min(1).max(12).optional(),
  maxH: z.number().int().min(1).max(20).optional(),
});
export type WidgetLayout = z.infer<typeof widgetLayoutSchema>;

export const dashboardWidgetSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string().min(1),
  type: widgetTypeSchema,
  title: z.string().min(1),
  description: z.string().optional(),
  trackerId: z.string().optional(),
  fieldId: z.string().optional(),
  secondaryTrackerId: z.string().optional(),
  secondaryFieldId: z.string().optional(),
  aggregation: aggregationSchema.optional(),
  range: timeRangeSchema.optional(),
  text: z.string().optional(),
  showGoal: z.boolean().default(true),
  layout: widgetLayoutSchema,
});
export type DashboardWidget = z.infer<typeof dashboardWidgetSchema>;

export const dashboardSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string().min(1),
  ownerId: z.string().min(1).optional(),
  title: z.string().min(1),
  description: z.string().default(""),
  category: z.string().min(1),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  defaultRange: timeRangeSchema,
  widgets: z.array(dashboardWidgetSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

export type DashboardDraft = Omit<
  Dashboard,
  "schemaVersion" | "id" | "ownerId" | "createdAt" | "updatedAt"
>;

export type WidgetDraft = Omit<DashboardWidget, "schemaVersion" | "id">;
