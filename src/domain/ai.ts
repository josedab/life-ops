import { z } from "zod";

export const aiAuditEventSchema = z.object({
  id: z.string().min(1),
  occurredAt: z.string().datetime(),
  capability: z.enum([
    "dashboard_plan",
    "tracker_plan",
    "widget_query",
    "weekly_review_phrase",
  ]),
  privacyTier: z.enum(["local", "schema_only", "aggregate"]),
  source: z.enum(["local", "ai_gateway", "fallback"]),
  trackerIds: z.array(z.string().min(1)),
  sentFields: z.array(z.string().min(1)),
  warning: z.string().optional(),
});
export type AIAuditEvent = z.infer<typeof aiAuditEventSchema>;
