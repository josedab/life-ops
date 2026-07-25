import type {
  Dispatch,
  MutableRefObject,
} from "react";

import type { WorkspaceAction } from "@/application/workspace/workspace-reducer";
import type { AppState } from "@/domain";
import type { WorkspaceRepository } from "@/infrastructure/storage/workspace-repository";

export type WorkspaceActionDependencies = {
  dispatch: Dispatch<WorkspaceAction>;
  stateRef: MutableRefObject<AppState>;
  repository: WorkspaceRepository;
  now: () => Date;
  idFactory: (prefix: string) => string;
  reportStorageError: (message: string) => void;
};
