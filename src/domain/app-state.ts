import { z } from "zod";

import { aiAuditEventSchema } from "@/domain/ai";
import { timeRangeSchema } from "@/domain/common";
import {
  annotationSchema,
  experimentSchema,
  personalSloSchema,
} from "@/domain/context";
import { dashboardSchema } from "@/domain/dashboard";
import { trackerEntrySchema } from "@/domain/entry";
import { weeklyReviewSchema } from "@/domain/review";
import { trackerSchema } from "@/domain/tracker";

export const preferencesSchema = z.object({
  homeRange: timeRangeSchema,
  weekStartsOn: z.union([z.literal(0), z.literal(1)]),
  locale: z.string().min(2),
  timezone: z.string().min(1),
  onboarding: z.enum(["pending", "demo", "complete"]),
  lastBackupAt: z.string().datetime().optional(),
  ingestToken: z.string().min(16).optional(),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const appStateSchema = z.object({
  version: z.literal(2),
  profile: z.object({
    id: z.string(),
    displayName: z.string(),
  }),
  trackers: z.array(trackerSchema),
  entries: z.array(trackerEntrySchema),
  dashboards: z.array(dashboardSchema),
  annotations: z.array(annotationSchema),
  weeklyReviews: z.array(weeklyReviewSchema),
  experiments: z.array(experimentSchema),
  slos: z.array(personalSloSchema),
  aiAuditLog: z.array(aiAuditEventSchema),
  preferences: preferencesSchema,
});
export type AppState = z.infer<typeof appStateSchema>;

export function getBrowserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export const EMPTY_APP_STATE: AppState = {
  version: 2,
  profile: {
    id: "local-user",
    displayName: "Alex",
  },
  trackers: [],
  entries: [],
  dashboards: [],
  annotations: [],
  weeklyReviews: [],
  experiments: [],
  slos: [],
  aiAuditLog: [],
  preferences: {
    homeRange: "30d",
    weekStartsOn: 1,
    locale: "en",
    timezone: "UTC",
    onboarding: "pending",
  },
};
