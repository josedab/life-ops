"use client";

import { createContext, useContext } from "react";

export type ShellActions = {
  openQuickLog: (trackerId?: string, entryId?: string) => void;
  openCreateTracker: () => void;
  openData: () => void;
  notify: (
    message: string,
    action?: { label: string; onClick: () => void },
  ) => void;
};

export const ShellContext = createContext<ShellActions | null>(null);

export function useShell(): ShellActions {
  const context = useContext(ShellContext);
  if (!context) {
    throw new Error("useShell must be used within AppShell");
  }
  return context;
}
