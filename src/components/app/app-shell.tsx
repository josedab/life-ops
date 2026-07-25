"use client";

import { Menu, Plus, Radio } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useApp } from "@/components/app/app-provider";
import { CommandPalette } from "@/components/app/command-palette";
import { DataDialog } from "@/components/app/data-dialog";
import { Brand } from "@/components/app/navigation/brand";
import { MobileNavigation } from "@/components/app/navigation/mobile-navigation";
import { Sidebar } from "@/components/app/navigation/sidebar";
import {
  ShellContext,
  useShell,
  type ShellActions,
} from "@/components/app/shell-context";
import { Toast, type ToastMessage } from "@/components/app/toast";
import { OnboardingDialog } from "@/components/onboarding/onboarding-dialog";
import { CreateTrackerDialog } from "@/components/tracker/create-tracker-dialog";
import { QuickLogDialog } from "@/components/tracker/quick-log-dialog";
import { Button } from "@/components/ui/button";

export function AppShell({ children }: { children: ReactNode }) {
  const { state, hydrated, storageNotice } = useApp();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickLogTrackerId, setQuickLogTrackerId] = useState<string>();
  const [quickLogEntryId, setQuickLogEntryId] = useState<string>();
  const [createTrackerOpen, setCreateTrackerOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [renderedAt] = useState(() => Date.now());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback<ShellActions["notify"]>((message, action) => {
    setToast({ message, action });
  }, []);
  const openQuickLog = useCallback<ShellActions["openQuickLog"]>(
    (trackerId, entryId) => {
      setQuickLogTrackerId(trackerId);
      setQuickLogEntryId(entryId);
      setQuickLogOpen(true);
    },
    [],
  );
  const actions = useMemo<ShellActions>(
    () => ({
      openQuickLog,
      openCreateTracker: () => setCreateTrackerOpen(true),
      openData: () => setDataOpen(true),
      notify,
    }),
    [notify, openQuickLog],
  );

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timeout = window.setTimeout(() => setToast(null), 3_400);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (
        !isTyping &&
        event.key.toLowerCase() === "k" &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!hydrated) {
    return <HydrationScreen />;
  }

  const trackers = state.trackers.filter((tracker) => !tracker.archived);
  const backupDue =
    state.entries.some((entry) => !entry.deletedAt) &&
    (!state.preferences.lastBackupAt ||
      renderedAt - new Date(state.preferences.lastBackupAt).getTime() >
        14 * 86_400_000);

  if (pathname.startsWith("/share")) {
    return (
      <ShellContext.Provider value={actions}>
        {children}
        {toast ? (
          <Toast toast={toast} onDismiss={() => setToast(null)} compact />
        ) : null}
      </ShellContext.Provider>
    );
  }

  return (
    <ShellContext.Provider value={actions}>
      <a
        href="#main-content"
        className="fixed left-4 top-3 z-[1100] -translate-y-20 rounded-lg bg-[var(--ink)] px-4 py-2 text-sm font-medium text-white focus:translate-y-0"
      >
        Skip to content
      </a>
      <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
        <Sidebar
          pathname={pathname}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          dashboards={state.dashboards}
          trackers={trackers}
          onQuickLog={() => openQuickLog()}
          onCreateTracker={() => setCreateTrackerOpen(true)}
          onOpenData={() => setDataOpen(true)}
          onOpenCommands={() => setCommandOpen(true)}
        />

        <div className="min-h-dvh lg:pl-[17rem]">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--canvas)_90%,transparent)] px-4 backdrop-blur-xl lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="grid size-11 cursor-pointer place-items-center rounded-xl text-[var(--ink)] hover:bg-[var(--paper)]"
              aria-label="Open navigation"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <Brand compact />
            <Button size="icon" onClick={() => openQuickLog()}>
              <Plus className="size-5" aria-hidden="true" />
              <span className="sr-only">Log a signal</span>
            </Button>
          </header>

          {storageNotice ? (
            <NoticeBanner>{storageNotice}</NoticeBanner>
          ) : null}
          {backupDue ? (
            <NoticeBanner action="Export now" onAction={() => setDataOpen(true)}>
              Your local workspace has not been backed up in the last 14 days.
            </NoticeBanner>
          ) : null}

          <main id="main-content" className="pb-24 lg:pb-0">
            {children}
          </main>
        </div>

        <MobileNavigation
          pathname={pathname}
          dashboardId={state.dashboards[0]?.id}
          trackerId={trackers[0]?.id}
          onOpenData={() => setDataOpen(true)}
        />

        {quickLogOpen ? (
          <QuickLogDialog
            open
            onClose={() => setQuickLogOpen(false)}
            initialTrackerId={quickLogTrackerId}
            initialEntryId={quickLogEntryId}
            onSaved={notify}
          />
        ) : null}
        {createTrackerOpen ? (
          <CreateTrackerDialog
            open
            onClose={() => setCreateTrackerOpen(false)}
            onCreated={notify}
          />
        ) : null}
        {dataOpen ? (
          <DataDialog
            open
            onClose={() => setDataOpen(false)}
            onNotify={notify}
          />
        ) : null}
        {state.preferences.onboarding === "pending" ? (
          <OnboardingDialog />
        ) : null}
        {commandOpen ? (
          <CommandPalette
            open
            onClose={() => setCommandOpen(false)}
            onQuickLog={openQuickLog}
            onCreateTracker={() => setCreateTrackerOpen(true)}
            onOpenData={() => setDataOpen(true)}
          />
        ) : null}
        {toast ? (
          <Toast toast={toast} onDismiss={() => setToast(null)} />
        ) : null}
      </div>
    </ShellContext.Provider>
  );
}

function HydrationScreen() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--canvas)] px-6">
      <div className="text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[var(--ink)] text-[var(--accent)]">
          <Radio className="size-5 animate-pulse" aria-hidden="true" />
        </span>
        <p className="mt-5 font-display text-2xl text-[var(--ink)]">
          Calibrating your observatory
        </p>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Reading the local workspace…
        </p>
      </div>
    </div>
  );
}

function NoticeBanner({
  children,
  action,
  onAction,
}: {
  children: ReactNode;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-4 border-b border-[#d9b35f] bg-[#fff4d6] px-5 py-2.5 text-sm text-[#684b0c] lg:px-8"
    >
      <span>{children}</span>
      {action && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="min-h-8 shrink-0 cursor-pointer rounded-lg px-2.5 text-xs font-semibold underline underline-offset-4"
        >
          {action}
        </button>
      ) : null}
    </div>
  );
}

export { useShell };
