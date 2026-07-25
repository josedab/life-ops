import { appStateSchema, type AppState, type TrackerEntry } from "@/domain";
import type {
  QuarantinedWorkspace,
  WorkspaceLoadResult,
  WorkspaceRepository,
} from "@/infrastructure/storage/workspace-repository";

export class MemoryWorkspaceRepository implements WorkspaceRepository {
  private state: AppState;
  private quarantines = new Map<string, QuarantinedWorkspace>();

  constructor(initialState: AppState) {
    this.state = appStateSchema.parse(initialState);
  }

  async load(): Promise<WorkspaceLoadResult> {
    return {
      state: structuredClone(this.state),
      persistenceBlocked: false,
    };
  }

  async saveMetadata(state: AppState): Promise<void> {
    this.state = appStateSchema.parse({
      ...state,
      entries: this.state.entries,
    });
  }

  async putEntry(entry: TrackerEntry): Promise<void> {
    const index = this.state.entries.findIndex(
      (candidate) => candidate.id === entry.id,
    );
    this.state.entries =
      index === -1
        ? [...this.state.entries, entry]
        : this.state.entries.map((candidate) =>
            candidate.id === entry.id ? entry : candidate,
          );
  }

  async putEntries(entries: TrackerEntry[]): Promise<void> {
    for (const entry of entries) {
      await this.putEntry(entry);
    }
  }

  async replaceWorkspace(state: AppState): Promise<void> {
    this.state = appStateSchema.parse(structuredClone(state));
  }

  async clearWorkspace(): Promise<void> {
    this.state = appStateSchema.parse({
      ...this.state,
      trackers: [],
      entries: [],
      dashboards: [],
      annotations: [],
      weeklyReviews: [],
      experiments: [],
      slos: [],
      aiAuditLog: [],
    });
  }

  listQuarantines(): QuarantinedWorkspace[] {
    return [...this.quarantines.values()];
  }

  removeQuarantine(key: string): void {
    this.quarantines.delete(key);
  }

  async discardUnreadableState(): Promise<void> {
    await this.clearWorkspace();
  }

  snapshot(): AppState {
    return structuredClone(this.state);
  }
}
