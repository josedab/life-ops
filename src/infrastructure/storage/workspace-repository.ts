import type { AppState } from "@/domain/app-state";
import type { TrackerEntry } from "@/domain/entry";

export type QuarantinedWorkspace = {
  key: string;
  createdAt: string;
  reason: string;
  raw: string;
  sourceKey: string;
};

export type WorkspaceLoadResult = {
  state: AppState;
  notice?: string;
  quarantine?: QuarantinedWorkspace;
  persistenceBlocked: boolean;
};

export interface WorkspaceRepository {
  load(): Promise<WorkspaceLoadResult>;
  saveMetadata(state: AppState): Promise<void>;
  putEntry(entry: TrackerEntry): Promise<void>;
  putEntries(entries: TrackerEntry[]): Promise<void>;
  replaceWorkspace(state: AppState): Promise<void>;
  clearWorkspace(): Promise<void>;
  listQuarantines(): QuarantinedWorkspace[];
  removeQuarantine(key: string): void;
  discardUnreadableState(sourceKey: string): Promise<void>;
}
