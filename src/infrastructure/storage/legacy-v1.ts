import { z } from "zod";

import { timeRangeSchema } from "@/domain/common";
import {
  aggregationSchema,
  widgetLayoutSchema,
  widgetTypeSchema,
} from "@/domain/dashboard";
import { entryValueSchema } from "@/domain/entry";
import {
  trackerFieldSchema,
  trackerGoalSchema,
  trackerIconSchema,
  trackerKindSchema,
} from "@/domain/tracker";

const legacyTrackerSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(""),
  category: z.string().min(1),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: trackerIconSchema,
  kind: trackerKindSchema,
  fields: z.array(trackerFieldSchema).min(1),
  primaryFieldId: z.string().min(1),
  cadence: z.enum(["daily", "weekly", "flexible"]),
  goal: trackerGoalSchema.optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  archived: z.boolean().default(false),
});

const legacyEntrySchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  trackerId: z.string().min(1),
  occurredAt: z.string().datetime(),
  values: z.record(z.string(), entryValueSchema),
  note: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const legacyWidgetSchema = z.object({
  schemaVersion: z.literal(1),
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

const legacyDashboardSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(""),
  category: z.string().min(1),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  defaultRange: timeRangeSchema,
  widgets: z.array(legacyWidgetSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const legacyAppStateV1Schema = z.object({
  version: z.literal(1),
  profile: z.object({
    id: z.string(),
    displayName: z.string(),
  }),
  trackers: z.array(legacyTrackerSchema),
  entries: z.array(legacyEntrySchema),
  dashboards: z.array(legacyDashboardSchema),
  preferences: z.object({
    homeRange: timeRangeSchema,
    weekStartsOn: z.union([z.literal(0), z.literal(1)]),
  }),
});
export type LegacyAppStateV1 = z.infer<typeof legacyAppStateV1Schema>;
