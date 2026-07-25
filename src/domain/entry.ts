import { z } from "zod";

import { localDateSchema } from "@/domain/common";

export const entryValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
]);
export type EntryValue = z.infer<typeof entryValueSchema>;

export const entrySourceSchema = z.object({
  kind: z.enum(["manual", "import", "integration", "derived"]),
  provider: z.string().min(1).optional(),
  externalId: z.string().min(1).optional(),
  importedAt: z.string().datetime().optional(),
  confidence: z.number().min(0).max(1).optional(),
});
export type EntrySource = z.infer<typeof entrySourceSchema>;

export const trackerEntrySchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string().min(1),
  ownerId: z.string().min(1).optional(),
  trackerId: z.string().min(1),
  occurredAt: z.string().datetime(),
  localDate: localDateSchema,
  timezone: z.string().min(1),
  status: z.enum(["logged", "planned"]),
  values: z.record(z.string(), entryValueSchema),
  note: z.string().optional(),
  source: entrySourceSchema,
  deletedAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type TrackerEntry = z.infer<typeof trackerEntrySchema>;

export type EntryDraft = {
  trackerId: string;
  occurredAt: string;
  localDate?: string;
  timezone?: string;
  status?: TrackerEntry["status"];
  values: Record<string, EntryValue>;
  note?: string;
  source?: EntrySource;
};
