"use client";

import { ArrowLeft, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { useShell } from "@/components/app/app-shell";
import { AIDashboardDialog } from "@/components/dashboard/ai-dashboard-dialog";
import { TimeRangeControl } from "@/components/dashboard/time-range-control";
import { EntryHistory } from "@/components/tracker/workspace/entry-history";
import { TrackerChart } from "@/components/tracker/workspace/tracker-chart";
import { TrackerDefinition } from "@/components/tracker/workspace/tracker-definition";
import { TrackerMetrics } from "@/components/tracker/workspace/tracker-metrics";
import { TrackerIcon } from "@/components/tracker/tracker-icon";
import { TrackerSettingsDialog } from "@/components/tracker/tracker-settings-dialog";
import { Button } from "@/components/ui/button";
import {
  buildDailySeries,
  currentLocalDate,
  entriesForTracker,
  getTrackerField,
  getTrackerStats,
  plannedEntriesForTracker,
  type TimeRange,
  type TrackerEntry,
} from "@/domain";
import { sortEntriesNewest } from "@/lib/analytics";

export function TrackerPage() {
  const params = useParams<{ trackerId: string }>();
  const { state, deleteEntry, restoreEntry } = useApp();
  const { openQuickLog, notify } = useShell();
  const tracker = state.trackers.find((item) => item.id === params.trackerId);
  const [range, setRange] = useState<TimeRange>("30d");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [renderedAt] = useState(() => new Date());

  const trackerEntries = useMemo(
    () =>
      tracker
        ? entriesForTracker(tracker.id, state.entries, range, renderedAt)
        : [],
    [range, renderedAt, state.entries, tracker],
  );

  if (!tracker) {
    return <MissingTracker />;
  }

  const field = getTrackerField(tracker);
  const stats = getTrackerStats(
    tracker,
    state.entries,
    range,
    tracker.primaryFieldId,
    undefined,
    renderedAt,
    state.annotations,
    state.preferences.weekStartsOn,
  );
  const series = buildDailySeries(
    tracker,
    state.entries,
    range,
    tracker.primaryFieldId,
    undefined,
    renderedAt,
  );
  const recentEntries = sortEntriesNewest(trackerEntries).slice(0, 30);
  const plannedEntries = plannedEntriesForTracker(
    tracker.id,
    state.entries,
    currentLocalDate(renderedAt, state.preferences.timezone),
  ).slice(0, 10);

  function removeEntry(entry: TrackerEntry) {
    const deleted = deleteEntry(entry.id);
    if (deleted) {
      notify("Entry moved to trash", {
        label: "Undo",
        onClick: () => restoreEntry(deleted.id),
      });
    }
  }

  return (
    <>
      <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Life overview
        </Link>

        <header className="mt-5 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <span
              className="grid size-14 shrink-0 place-items-center rounded-2xl sm:size-16"
              style={{
                color: tracker.color,
                backgroundColor: `color-mix(in srgb, ${tracker.color} 15%, var(--paper))`,
              }}
            >
              <TrackerIcon
                name={tracker.icon}
                className="size-6 sm:size-7"
                aria-hidden="true"
              />
            </span>
            <div>
              <p className="eyebrow">{tracker.category}</p>
              <h1 className="mt-2 font-display text-[clamp(2.5rem,5vw,5rem)] leading-[0.96] tracking-[-0.045em] text-[var(--ink)]">
                {tracker.name}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-muted)]">
                {tracker.description ||
                  "A flexible signal in your personal observatory."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <TimeRangeControl value={range} onChange={setRange} compact />
            <Button variant="secondary" onClick={() => setSettingsOpen(true)}>
              <Pencil className="size-4" aria-hidden="true" />
              Configure
            </Button>
            <Button onClick={() => openQuickLog(tracker.id)}>
              <Plus className="size-4" aria-hidden="true" />
              Log {tracker.name.toLowerCase()}
            </Button>
          </div>
        </header>

        <TrackerMetrics
          tracker={tracker}
          field={field}
          stats={stats}
          entries={recentEntries}
          rangeLabel={range}
        />

        <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.62fr)]">
          <article className="panel min-h-[28rem] overflow-hidden">
            <div className="border-b border-[var(--line)] px-5 py-5 sm:px-6">
              <p className="eyebrow">Direction</p>
              <h2 className="mt-2 font-display text-3xl text-[var(--ink)]">
                {tracker.kind === "journal"
                  ? "Reflection cadence"
                  : `${field?.label ?? "Signal"} over time`}
              </h2>
            </div>
            <TrackerChart
              tracker={tracker}
              field={field}
              series={series}
              entries={recentEntries}
              annotations={state.annotations}
            />
          </article>
          <TrackerDefinition
            tracker={tracker}
            field={field}
            onBuildDashboard={() => setAiOpen(true)}
          />
        </section>

        <EntryHistory
          eyebrow="Audit trail"
          title="Entry history"
          entries={recentEntries}
          tracker={tracker}
          emptyText="No entries in this range"
          onAdd={() => openQuickLog(tracker.id)}
          onEdit={(entry) => openQuickLog(tracker.id, entry.id)}
          onDelete={removeEntry}
        />

        {plannedEntries.length ? (
          <EntryHistory
            eyebrow="Ahead"
            title="Planned signals"
            entries={plannedEntries}
            tracker={tracker}
            emptyText="No planned signals"
            onEdit={(entry) => openQuickLog(tracker.id, entry.id)}
            onDelete={removeEntry}
          />
        ) : null}
      </div>

      {settingsOpen ? (
        <TrackerSettingsDialog
          open
          onClose={() => setSettingsOpen(false)}
          tracker={tracker}
          onSaved={notify}
        />
      ) : null}
      {aiOpen ? (
        <AIDashboardDialog
          open
          onClose={() => setAiOpen(false)}
          onCreated={notify}
        />
      ) : null}
    </>
  );
}

function MissingTracker() {
  return (
    <div className="mx-auto grid min-h-[70dvh] max-w-2xl place-items-center px-6 py-12 text-center">
      <div>
        <p className="eyebrow">Tracker unavailable</p>
        <h1 className="mt-3 font-display text-4xl text-[var(--ink)]">
          This signal is no longer in your workspace.
        </h1>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] underline underline-offset-4"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to overview
        </Link>
      </div>
    </div>
  );
}
