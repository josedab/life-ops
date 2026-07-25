import {
  Beaker,
  ClipboardCheck,
  Database,
  Gauge,
  PanelLeftClose,
  Plus,
  X,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "@/components/app/navigation/brand";
import { TrackerIcon } from "@/components/tracker/tracker-icon";
import { Button } from "@/components/ui/button";
import type { Dashboard, Tracker } from "@/domain";
import { cn } from "@/lib/utils";

export function Sidebar({
  pathname,
  open,
  onClose,
  dashboards,
  trackers,
  onQuickLog,
  onCreateTracker,
  onOpenData,
  onOpenCommands,
}: {
  pathname: string;
  open: boolean;
  onClose: () => void;
  dashboards: Dashboard[];
  trackers: Tracker[];
  onQuickLog: () => void;
  onCreateTracker: () => void;
  onOpenData: () => void;
  onOpenCommands: () => void;
}) {
  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-50 cursor-default bg-[rgba(16,20,19,0.46)] lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[60] flex w-[17rem] flex-col border-r border-[var(--line)] bg-[var(--paper)] transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-20 items-center justify-between px-5">
          <Brand onNavigate={onClose} />
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 cursor-pointer place-items-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <PanelLeftClose
            className="hidden size-4 text-[var(--ink-faint)] lg:block"
            aria-hidden="true"
          />
        </div>

        <div className="px-4">
          <Button className="w-full" onClick={onQuickLog}>
            <Plus className="size-4" aria-hidden="true" />
            Log signal
          </Button>
          <button
            type="button"
            onClick={onOpenCommands}
            className="mt-2 flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg px-2.5 text-xs text-[var(--ink-faint)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]"
          >
            Commands
            <kbd className="rounded border border-[var(--line-strong)] px-1.5 py-0.5 font-mono text-[0.65rem]">
              ⌘K
            </kbd>
          </button>
        </div>

        <nav className="mt-5 min-h-0 flex-1 overflow-y-auto px-3 pb-5">
          <PrimaryLink
            href="/"
            label="Life overview"
            active={pathname === "/"}
            onClick={onClose}
            icon={<Gauge className="size-[1.1rem]" aria-hidden="true" />}
          />
          <PrimaryLink
            href="/review"
            label="Weekly review"
            active={pathname === "/review"}
            onClick={onClose}
            icon={
              <ClipboardCheck className="size-[1.1rem]" aria-hidden="true" />
            }
          />
          <PrimaryLink
            href="/lab"
            label="Personal lab"
            active={pathname === "/lab"}
            onClick={onClose}
            icon={<Beaker className="size-[1.1rem]" aria-hidden="true" />}
          />

          <SidebarSection title="Dashboards">
            {dashboards.map((dashboard) => (
              <Link
                key={dashboard.id}
                href={`/dashboards/${dashboard.id}`}
                onClick={onClose}
                className={cn(
                  "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                  pathname === `/dashboards/${dashboard.id}`
                    ? "bg-[var(--paper-raised)] font-semibold text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]",
                )}
              >
                <span
                  className="size-2.5 shrink-0 rounded-[0.2rem]"
                  style={{ backgroundColor: dashboard.accent }}
                />
                <span className="truncate">{dashboard.title}</span>
              </Link>
            ))}
          </SidebarSection>

          <SidebarSection
            title="Trackers"
            actionLabel="Create tracker"
            onAction={onCreateTracker}
          >
            {trackers.map((tracker) => (
              <Link
                key={tracker.id}
                href={`/trackers/${tracker.id}`}
                onClick={onClose}
                className={cn(
                  "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                  pathname === `/trackers/${tracker.id}`
                    ? "bg-[var(--paper-raised)] font-semibold text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]",
                )}
              >
                <TrackerIcon
                  name={tracker.icon}
                  className="size-4 shrink-0"
                  style={{ color: tracker.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{tracker.name}</span>
              </Link>
            ))}
          </SidebarSection>
        </nav>

        <div className="border-t border-[var(--line)] p-3">
          <button
            type="button"
            onClick={onOpenData}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]"
          >
            <Database className="size-[1.1rem]" aria-hidden="true" />
            Data & privacy
          </button>
          <div className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2">
            <span className="grid size-8 place-items-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--ink)]">
              A
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                Local workspace
              </span>
              <span className="block text-xs text-[var(--ink-faint)]">
                Stored on this device
              </span>
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}

function PrimaryLink({
  href,
  label,
  active,
  onClick,
  icon,
}: {
  href: string;
  label: string;
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "mt-1 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors first:mt-0",
        active
          ? "bg-[var(--ink)] text-[var(--paper)]"
          : "text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}

function SidebarSection({
  title,
  children,
  actionLabel,
  onAction,
}: {
  title: string;
  children: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <section className="mt-6">
      <div className="mb-1.5 flex h-8 items-center justify-between px-3">
        <h2 className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
          {title}
        </h2>
        {onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-[var(--ink-faint)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]"
            aria-label={actionLabel}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}
