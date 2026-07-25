import { z } from "zod";

import { appStateSchema, type AppState } from "@/domain";
import { migrateAppState } from "@/infrastructure/storage/migrations";
import type { QuarantinedWorkspace } from "@/infrastructure/storage/workspace-repository";

const quarantineSchema = z.object({
  key: z.string(),
  createdAt: z.string().datetime(),
  reason: z.string(),
  raw: z.string(),
  sourceKey: z.string(),
});

export const backupBundleSchema = z.object({
  formatVersion: z.literal(2),
  exportedAt: z.string().datetime(),
  checksum: z.string().min(1),
  state: appStateSchema,
  quarantines: z.array(quarantineSchema),
});
export type BackupBundle = z.infer<typeof backupBundleSchema>;

const backupPayloadSchema = z.object({
  state: appStateSchema,
  quarantines: z.array(quarantineSchema),
});

export type BackupPreview = {
  trackers: { current: number; incoming: number };
  entries: { current: number; incoming: number };
  dashboards: { current: number; incoming: number };
  annotations: { current: number; incoming: number };
  reviews: { current: number; incoming: number };
  quarantines: number;
};

function checksum(value: string): string {
  let hash = 2_166_136_261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function createBackupBundle(
  state: AppState,
  quarantines: QuarantinedWorkspace[],
  now = new Date(),
): BackupBundle {
  const normalized = backupPayloadSchema.parse({ state, quarantines });
  const payload = JSON.stringify(normalized);
  return backupBundleSchema.parse({
    formatVersion: 2,
    exportedAt: now.toISOString(),
    checksum: checksum(payload),
    ...normalized,
  });
}

export function parseBackupInput(raw: string): BackupBundle {
  const parsed = JSON.parse(raw) as unknown;
  const bundle = backupBundleSchema.safeParse(parsed);
  if (bundle.success) {
    const payload = JSON.stringify({
      state: bundle.data.state,
      quarantines: bundle.data.quarantines,
    });
    if (checksum(payload) !== bundle.data.checksum) {
      throw new Error("Backup checksum does not match its contents.");
    }
    return bundle.data;
  }
  const state = migrateAppState(parsed);
  return createBackupBundle(state, [], new Date());
}

export function previewBackup(
  current: AppState,
  bundle: BackupBundle,
): BackupPreview {
  return {
    trackers: {
      current: current.trackers.length,
      incoming: bundle.state.trackers.length,
    },
    entries: {
      current: current.entries.length,
      incoming: bundle.state.entries.length,
    },
    dashboards: {
      current: current.dashboards.length,
      incoming: bundle.state.dashboards.length,
    },
    annotations: {
      current: current.annotations.length,
      incoming: bundle.state.annotations.length,
    },
    reviews: {
      current: current.weeklyReviews.length,
      incoming: bundle.state.weeklyReviews.length,
    },
    quarantines: bundle.quarantines.length,
  };
}
