import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import { z } from "zod";

import { entriesInRange } from "@/lib/analytics";
import {
  dashboardSchema,
  timeRangeSchema,
  trackerEntrySchema,
  trackerSchema,
  type Dashboard,
  type TimeRange,
  type Tracker,
  type TrackerEntry,
} from "@/lib/domain";

export const sharePolicySchema = z.object({
  allowedTrackerIds: z.array(z.string().min(1)).min(1),
  expiresAt: z.string().datetime().optional(),
  redactTimeOfDay: z.boolean(),
  roundNumbers: z.boolean(),
});
export type SharePolicy = z.infer<typeof sharePolicySchema>;

export const shareSnapshotSchema = z.object({
  version: z.literal(2),
  createdAt: z.string().datetime(),
  range: timeRangeSchema,
  policy: sharePolicySchema,
  dashboard: dashboardSchema,
  trackers: z.array(trackerSchema),
  entries: z.array(trackerEntrySchema),
  privacy: z.object({
    notesRemoved: z.literal(true),
    freeTextRemoved: z.literal(true),
    exactTimesRemoved: z.boolean(),
    valuesRounded: z.boolean(),
    live: z.literal(false),
  }),
});
export type ShareSnapshot = z.infer<typeof shareSnapshotSchema>;

export type SharePreview = {
  trackerNames: string[];
  fields: Array<{ tracker: string; labels: string[] }>;
  entryCount: number;
  widgetCount: number;
  encodedLength: number;
  expiresAt?: string;
  warnings: string[];
};

export function getDashboardReferencedTrackerIds(
  dashboard: Dashboard,
): string[] {
  const ids = new Set<string>();
  for (const widget of dashboard.widgets) {
    if (widget.trackerId) {
      ids.add(widget.trackerId);
    }
    if (widget.secondaryTrackerId) {
      ids.add(widget.secondaryTrackerId);
    }
  }
  return [...ids];
}

function roundSharedNumber(value: number): number {
  const absolute = Math.abs(value);
  if (absolute < 10) {
    return Math.round(value * 2) / 2;
  }
  if (absolute < 100) {
    return Math.round(value / 5) * 5;
  }
  return Math.round(value / 10) * 10;
}

function redactTimestamp(entry: TrackerEntry): TrackerEntry {
  return {
    ...entry,
    occurredAt: `${entry.localDate}T12:00:00.000Z`,
    timezone: "UTC",
  };
}

function sanitizeTracker(tracker: Tracker): Tracker {
  const allowedFields = tracker.fields.filter(
    (field) =>
      field.type !== "text" &&
      field.type !== "select" &&
      (field.type !== "multi_select" || tracker.kind === "checklist"),
  );
  const primaryFieldId = allowedFields.some(
    (field) => field.id === tracker.primaryFieldId,
  )
    ? tracker.primaryFieldId
    : allowedFields[0]?.id ?? tracker.primaryFieldId;
  return {
    ...tracker,
    description: "",
    implementationIntention: undefined,
    excludeFromAI: undefined,
    fields: allowedFields,
    primaryFieldId,
  };
}

function sanitizeEntry(
  entry: TrackerEntry,
  tracker: Tracker,
  policy: SharePolicy,
): TrackerEntry {
  const allowedFieldIds = new Set(tracker.fields.map((field) => field.id));
  const values = Object.fromEntries(
    Object.entries(entry.values).flatMap(([fieldId, value]) => {
      if (!allowedFieldIds.has(fieldId) || typeof value === "string") {
        return [];
      }
      if (typeof value === "number" && policy.roundNumbers) {
        return [[fieldId, roundSharedNumber(value)]];
      }
      return [[fieldId, value]];
    }),
  );
  const sanitized = {
    ...entry,
    values,
    note: undefined,
    source: {
      kind: "derived" as const,
      provider: "shared-snapshot",
    },
  };
  return policy.redactTimeOfDay ? redactTimestamp(sanitized) : sanitized;
}

export function createShareSnapshot({
  dashboard,
  trackers,
  entries,
  range,
  policy,
  now = new Date(),
}: {
  dashboard: Dashboard;
  trackers: Tracker[];
  entries: TrackerEntry[];
  range: TimeRange;
  policy: SharePolicy;
  now?: Date;
}): ShareSnapshot {
  const parsedPolicy = sharePolicySchema.parse(policy);
  const allowedIds = new Set(parsedPolicy.allowedTrackerIds);
  const selectedTrackers = trackers
    .filter((tracker) => allowedIds.has(tracker.id))
    .map(sanitizeTracker)
    .filter((tracker) => tracker.fields.length > 0);
  const selectedIds = new Set(selectedTrackers.map((tracker) => tracker.id));
  const trackerById = new Map(
    selectedTrackers.map((tracker) => [tracker.id, tracker]),
  );

  const sanitizedWidgets = dashboard.widgets
    .filter((widget) => widget.type !== "note")
    .filter(
      (widget) =>
        (!widget.trackerId || selectedIds.has(widget.trackerId)) &&
        (!widget.secondaryTrackerId ||
          selectedIds.has(widget.secondaryTrackerId)),
    )
    .map((widget) => ({
      ...widget,
      text: undefined,
      fieldId:
        widget.trackerId &&
        trackerById
          .get(widget.trackerId)
          ?.fields.some((field) => field.id === widget.fieldId)
          ? widget.fieldId
          : trackerById.get(widget.trackerId ?? "")?.primaryFieldId,
      secondaryFieldId:
        widget.secondaryTrackerId &&
        trackerById
          .get(widget.secondaryTrackerId)
          ?.fields.some((field) => field.id === widget.secondaryFieldId)
          ? widget.secondaryFieldId
          : trackerById.get(widget.secondaryTrackerId ?? "")?.primaryFieldId,
    }));

  const selectedEntries = entriesInRange(entries, range, now)
    .filter((entry) => selectedIds.has(entry.trackerId))
    .map((entry) =>
      sanitizeEntry(entry, trackerById.get(entry.trackerId)!, parsedPolicy),
    );

  return shareSnapshotSchema.parse({
    version: 2,
    createdAt: now.toISOString(),
    range,
    policy: parsedPolicy,
    dashboard: {
      ...dashboard,
      defaultRange: range,
      widgets: sanitizedWidgets,
    },
    trackers: selectedTrackers,
    entries: selectedEntries,
    privacy: {
      notesRemoved: true,
      freeTextRemoved: true,
      exactTimesRemoved: parsedPolicy.redactTimeOfDay,
      valuesRounded: parsedPolicy.roundNumbers,
      live: false,
    },
  });
}

export function buildSharePreview(snapshot: ShareSnapshot): SharePreview {
  const encodedLength = encodeShareSnapshot(snapshot).length;
  const warnings: string[] = [];
  if (encodedLength > 32_000) {
    warnings.push(
      "This snapshot is too large for a reliable URL. Shorten the range or share fewer trackers.",
    );
  } else if (encodedLength > 8_000) {
    warnings.push(
      "This is a long link and some messaging apps may truncate it.",
    );
  }
  return {
    trackerNames: snapshot.trackers.map((tracker) => tracker.name),
    fields: snapshot.trackers.map((tracker) => ({
      tracker: tracker.name,
      labels: tracker.fields.map((field) => field.label),
    })),
    entryCount: snapshot.entries.length,
    widgetCount: snapshot.dashboard.widgets.length,
    encodedLength,
    expiresAt: snapshot.policy.expiresAt,
    warnings,
  };
}

export function encodeShareSnapshot(snapshot: ShareSnapshot): string {
  return compressToEncodedURIComponent(JSON.stringify(snapshot));
}

export function decodeShareSnapshot(
  value: string,
  now = new Date(),
): ShareSnapshot {
  const decompressed = decompressFromEncodedURIComponent(value);
  if (!decompressed) {
    throw new Error("Snapshot payload is empty or invalid.");
  }
  const snapshot = shareSnapshotSchema.parse(JSON.parse(decompressed));
  if (snapshot.policy.expiresAt && snapshot.policy.expiresAt <= now.toISOString()) {
    throw new Error("This shared snapshot has expired.");
  }
  return snapshot;
}
