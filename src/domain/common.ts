import { z } from "zod";

export const timeRangeSchema = z.enum(["7d", "30d", "90d", "year", "all"]);
export type TimeRange = z.infer<typeof timeRangeSchema>;

export const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD local date");

export const recordOwnerSchema = z.object({
  ownerId: z.string().min(1).optional(),
});
