"use client";

import {
  BarChart3,
  Beaker,
  ClipboardCheck,
  Database,
  Gauge,
  Plus,
  Radio,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Modal } from "@/components/ui/modal";

type Command = {
  id: string;
  label: string;
  detail: string;
  icon: React.ReactNode;
  run: () => void;
};

export function CommandPalette({
  open,
  onClose,
  onQuickLog,
  onCreateTracker,
  onOpenData,
}: {
  open: boolean;
  onClose: () => void;
  onQuickLog: (trackerId?: string) => void;
  onCreateTracker: () => void;
  onOpenData: () => void;
}) {
  const { state } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const commands = useMemo<Command[]>(() => {
    const closeThen = (action: () => void) => () => {
      onClose();
      action();
    };
    return [
      {
        id: "overview",
        label: "Open life overview",
        detail: "Go home",
        icon: <Gauge className="size-4" aria-hidden="true" />,
        run: closeThen(() => router.push("/")),
      },
      {
        id: "review",
        label: "Open weekly review",
        detail: "Reflect on this week",
        icon: <ClipboardCheck className="size-4" aria-hidden="true" />,
        run: closeThen(() => router.push("/review")),
      },
      {
        id: "lab",
        label: "Open personal lab",
        detail: "Context, experiments, and SLOs",
        icon: <Beaker className="size-4" aria-hidden="true" />,
        run: closeThen(() => router.push("/lab")),
      },
      {
        id: "log",
        label: "Log a signal",
        detail: "Choose any tracker",
        icon: <Plus className="size-4" aria-hidden="true" />,
        run: closeThen(() => onQuickLog()),
      },
      {
        id: "tracker-new",
        label: "Create a tracker",
        detail: "Start from a template",
        icon: <Radio className="size-4" aria-hidden="true" />,
        run: closeThen(onCreateTracker),
      },
      {
        id: "data",
        label: "Open data & privacy",
        detail: "Backups, imports, and recovered data",
        icon: <Database className="size-4" aria-hidden="true" />,
        run: closeThen(onOpenData),
      },
      ...state.trackers
        .filter((tracker) => !tracker.archived)
        .map((tracker) => ({
          id: `tracker-${tracker.id}`,
          label: tracker.name,
          detail: `Tracker · ${tracker.category}`,
          icon: <Radio className="size-4" aria-hidden="true" />,
          run: closeThen(() => router.push(`/trackers/${tracker.id}`)),
        })),
      ...state.dashboards.map((dashboard) => ({
        id: `dashboard-${dashboard.id}`,
        label: dashboard.title,
        detail: `Dashboard · ${dashboard.category}`,
        icon: <BarChart3 className="size-4" aria-hidden="true" />,
        run: closeThen(() => router.push(`/dashboards/${dashboard.id}`)),
      })),
    ];
  }, [
    onClose,
    onCreateTracker,
    onOpenData,
    onQuickLog,
    router,
    state.dashboards,
    state.trackers,
  ]);
  const normalized = query.trim().toLowerCase();
  const filtered = commands.filter(
    (command) =>
      !normalized ||
      `${command.label} ${command.detail}`.toLowerCase().includes(normalized),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Command palette"
      description="Navigate or act without memorizing single-key shortcuts."
      size="md"
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-faint)]"
          aria-hidden="true"
        />
        <input
          data-autofocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && filtered[0]) {
              filtered[0].run();
            }
          }}
          placeholder="Search trackers, dashboards, and actions"
          className="form-input pl-10"
          aria-label="Search commands"
        />
      </div>
      <div className="mt-3 max-h-[24rem] space-y-1 overflow-y-auto">
        {filtered.map((command) => (
          <button
            key={command.id}
            type="button"
            onClick={command.run}
            className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left hover:bg-[var(--paper-raised)]"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--paper-raised)] text-[var(--ink-muted)]">
              {command.icon}
            </span>
            <span>
              <span className="block text-sm font-semibold text-[var(--ink)]">
                {command.label}
              </span>
              <span className="mt-0.5 block text-xs text-[var(--ink-faint)]">
                {command.detail}
              </span>
            </span>
          </button>
        ))}
        {!filtered.length ? (
          <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
            No matching command.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
