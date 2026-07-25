import { z } from "zod";

import { entryValueSchema } from "@/domain/entry";

export const ingestedSignalSchema = z.object({
  trackerId: z.string().min(1),
  occurredAt: z.string().datetime(),
  values: z.record(z.string(), entryValueSchema),
  note: z.string().optional(),
  source: z.object({
    provider: z.string().min(1),
    externalId: z.string().min(1),
    confidence: z.number().min(0).max(1).optional(),
  }),
});
export type IngestedSignal = z.infer<typeof ingestedSignalSchema>;
