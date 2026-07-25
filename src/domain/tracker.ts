import { z } from "zod";

export const trackerKindSchema = z.enum([
  "habit",
  "quantity",
  "duration",
  "rating",
  "checklist",
  "journal",
  "milestone",
]);
export type TrackerKind = z.infer<typeof trackerKindSchema>;

export const trackerFieldTypeSchema = z.enum([
  "boolean",
  "number",
  "duration",
  "rating",
  "text",
  "select",
  "multi_select",
]);
export type TrackerFieldType = z.infer<typeof trackerFieldTypeSchema>;

export const trackerIconSchema = z.enum([
  "activity",
  "book",
  "brain",
  "check",
  "chess",
  "heart",
  "home",
  "journal",
  "moon",
  "sparkles",
  "target",
]);
export type TrackerIcon = z.infer<typeof trackerIconSchema>;

export const goalDirectionSchema = z.enum([
  "at_least",
  "at_most",
  "between",
]);
export type GoalDirection = z.infer<typeof goalDirectionSchema>;

export const trackerFieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: trackerFieldTypeSchema,
  unit: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().positive().optional(),
  options: z.array(z.string().min(1)).optional(),
  required: z.boolean().default(false),
});
export type TrackerField = z.infer<typeof trackerFieldSchema>;

export const trackerGoalSchema = z
  .object({
    type: z.enum(["frequency", "target", "range"]),
    target: z.number().positive(),
    period: z.enum(["day", "week", "month"]),
    direction: goalDirectionSchema.default("at_least"),
    max: z.number().positive().optional(),
  })
  .superRefine((goal, context) => {
    if (
      goal.direction === "between" &&
      (goal.max === undefined || goal.max < goal.target)
    ) {
      context.addIssue({
        code: "custom",
        path: ["max"],
        message: "A between goal requires max to be greater than target",
      });
    }
  });
export type TrackerGoal = z.infer<typeof trackerGoalSchema>;

export const implementationIntentionSchema = z.object({
  cue: z.string().trim().min(1),
  action: z.string().trim().min(1),
  location: z.string().trim().min(1).optional(),
});
export type ImplementationIntention = z.infer<
  typeof implementationIntentionSchema
>;

export const trackerSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string().min(1),
  ownerId: z.string().min(1).optional(),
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
  implementationIntention: implementationIntentionSchema.optional(),
  excludeFromAI: z.boolean().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  archived: z.boolean().default(false),
});
export type Tracker = z.infer<typeof trackerSchema>;

export const trackerDraftSchema = trackerSchema.omit({
  schemaVersion: true,
  id: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  archived: true,
});
export type TrackerDraft = z.infer<typeof trackerDraftSchema>;

export const trackerTemplateSchema = z.enum([
  "habit",
  "quantity",
  "duration",
  "rating",
  "checklist",
  "journal",
]);
export type TrackerTemplate = z.infer<typeof trackerTemplateSchema>;
