import { z } from "zod";

import { localDateSchema } from "@/domain/common";
import { goalDirectionSchema } from "@/domain/tracker";

export const annotationSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().min(1),
    ownerId: z.string().min(1).optional(),
    title: z.string().trim().min(1),
    category: z.enum([
      "health",
      "travel",
      "work",
      "relationship",
      "environment",
      "routine",
      "other",
    ]),
    startDate: localDateSchema,
    endDate: localDateSchema.optional(),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    note: z.string().optional(),
    trackerIds: z.array(z.string().min(1)).optional(),
    excludeFromBaselines: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .superRefine((annotation, context) => {
    if (annotation.endDate && annotation.endDate < annotation.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      });
    }
  });
export type Annotation = z.infer<typeof annotationSchema>;

export type AnnotationDraft = Omit<
  Annotation,
  "schemaVersion" | "id" | "ownerId" | "createdAt" | "updatedAt"
>;

export const experimentOutcomeSchema = z.object({
  status: z.enum(["improved", "declined", "inconclusive"]),
  baselineAverage: z.number().nullable(),
  experimentAverage: z.number().nullable(),
  changePercent: z.number().nullable(),
  baselineSamples: z.number().int().nonnegative(),
  experimentSamples: z.number().int().nonnegative(),
  summary: z.string(),
  evaluatedAt: z.string().datetime(),
});
export type ExperimentOutcome = z.infer<typeof experimentOutcomeSchema>;

export const experimentSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().min(1),
    ownerId: z.string().min(1).optional(),
    title: z.string().trim().min(1),
    hypothesis: z.string().trim().min(1),
    trackerId: z.string().min(1),
    fieldId: z.string().min(1),
    startDate: localDateSchema,
    endDate: localDateSchema,
    baselineDays: z.number().int().min(7).max(90),
    expectedDirection: z.enum(["increase", "decrease", "maintain"]),
    status: z.enum(["planned", "running", "completed", "cancelled"]),
    outcome: experimentOutcomeSchema.optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .superRefine((experiment, context) => {
    if (experiment.endDate < experiment.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      });
    }
  });
export type Experiment = z.infer<typeof experimentSchema>;

export type ExperimentDraft = Omit<
  Experiment,
  | "schemaVersion"
  | "id"
  | "ownerId"
  | "status"
  | "outcome"
  | "createdAt"
  | "updatedAt"
>;

export const personalSloSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  ownerId: z.string().min(1).optional(),
  title: z.string().trim().min(1),
  trackerId: z.string().min(1),
  fieldId: z.string().min(1),
  direction: goalDirectionSchema,
  target: z.number(),
  max: z.number().optional(),
  period: z.enum(["week", "month"]),
  requiredSuccessRate: z.number().min(50).max(100),
  windowPeriods: z.number().int().min(2).max(52),
  active: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type PersonalSlo = z.infer<typeof personalSloSchema>;

export type PersonalSloDraft = Omit<
  PersonalSlo,
  "schemaVersion" | "id" | "ownerId" | "active" | "createdAt" | "updatedAt"
>;
