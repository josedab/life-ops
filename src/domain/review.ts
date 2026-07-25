import { z } from "zod";

import { localDateSchema } from "@/domain/common";

export const weeklyReviewMetricSchema = z.object({
  trackerId: z.string().min(1),
  trackerName: z.string().min(1),
  label: z.string().min(1),
  current: z.number(),
  baseline: z.number().nullable(),
  changePercent: z.number().nullable(),
  adherencePercent: z.number().min(0).max(100).nullable(),
  sampleSize: z.number().int().nonnegative(),
  direction: z.enum(["up", "down", "flat"]),
  unit: z.string().optional(),
});
export type WeeklyReviewMetric = z.infer<typeof weeklyReviewMetricSchema>;

export const weeklyReviewInsightSchema = z.object({
  kind: z.enum([
    "baseline",
    "consistency",
    "correlation",
    "day_of_week",
    "data_quality",
  ]),
  title: z.string().min(1),
  body: z.string().min(1),
  trackerIds: z.array(z.string().min(1)),
  evidence: z.string().min(1),
  confidence: z.enum(["low", "medium", "high"]),
});
export type WeeklyReviewInsight = z.infer<typeof weeklyReviewInsightSchema>;

export const weeklyReviewSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  ownerId: z.string().min(1).optional(),
  weekStart: localDateSchema,
  weekEnd: localDateSchema,
  generatedAt: z.string().datetime(),
  metrics: z.array(weeklyReviewMetricSchema),
  insights: z.array(weeklyReviewInsightSchema),
  reflection: z.string().optional(),
  nextIntention: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WeeklyReview = z.infer<typeof weeklyReviewSchema>;
