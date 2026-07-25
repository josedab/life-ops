import { z } from "zod";

import type { IngestedSignal } from "@/domain/ingest/envelope";

const activityWatchEventSchema = z.object({
  id: z.union([z.string(), z.number()]),
  timestamp: z.string(),
  duration: z.number().nonnegative(),
  data: z.record(z.string(), z.unknown()),
});

const activityWatchBucketSchema = z.object({
  id: z.string().min(1),
  events: z.array(activityWatchEventSchema),
});

export function mapActivityWatchExport({
  input,
  trackerId,
  fieldId,
}: {
  input: unknown;
  trackerId: string;
  fieldId: string;
}): IngestedSignal[] {
  const parsed = z
    .union([
      z.array(activityWatchBucketSchema),
      z.record(z.string(), activityWatchBucketSchema),
    ])
    .parse(input);
  const buckets = Array.isArray(parsed) ? parsed : Object.values(parsed);
  return buckets.flatMap((bucket) =>
    bucket.events.map((event) => ({
      trackerId,
      occurredAt: new Date(event.timestamp).toISOString(),
      values: {
        [fieldId]: Math.round((event.duration / 60) * 10) / 10,
      },
      note:
        typeof event.data.title === "string" ? event.data.title : undefined,
      source: {
        provider: `activitywatch:${bucket.id}`,
        externalId: String(event.id),
      },
    })),
  );
}
