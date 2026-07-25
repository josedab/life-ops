"use client";

import { Plus, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { useMemo, useState } from "react";

import { buildOverviewModel } from "@/application/overview/build-overview-model";
import { useApp } from "@/components/app/app-provider";
import { useShell } from "@/components/app/app-shell";
import { AIDashboardDialog } from "@/components/dashboard/ai-dashboard-dialog";
import { DashboardGallery } from "@/components/dashboard/overview/dashboard-gallery";
import { InsightFeed } from "@/components/dashboard/overview/insight-feed";
import { RhythmPanel } from "@/components/dashboard/overview/rhythm-panel";
import { SummaryStrip } from "@/components/dashboard/overview/summary-strip";
import { TodayPanel } from "@/components/dashboard/overview/today-panel";
import { TrackerGallery } from "@/components/dashboard/overview/tracker-gallery";
import { TimeRangeControl } from "@/components/dashboard/time-range-control";
import { Button } from "@/components/ui/button";
import type { Tracker } from "@/domain";
import { getTrackerField } from "@/domain/analytics";

export function OverviewPage() {
  const { state, setHomeRange, addEntry } = useApp();
  const { openQuickLog, openCreateTracker, notify } = useShell();
  const [aiOpen, setAiOpen] = useState(false);
  const [renderedAt] = useState(() => new Date());
  const range = state.preferences.homeRange;
  const model = useMemo(
    () => buildOverviewModel(state, range, renderedAt),
    [range, renderedAt, state],
  );

  function captureToday(tracker: Tracker, captured: boolean) {
    const primaryField = getTrackerField(tracker);
    if (
      !captured &&
      tracker.kind === "habit" &&
      primaryField?.type === "boolean"
    ) {
      addEntry({
        trackerId: tracker.id,
        occurredAt: new Date().toISOString(),
        values: { [primaryField.id]: true },
      });
      notify(`${tracker.name} logged`);
      return;
    }
    openQuickLog(tracker.id);
  }

  return (
    <>
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        <header className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="eyebrow">{format(new Date(), "EEEE, d MMMM")}</p>
            <h1 className="mt-3 max-w-3xl font-display text-[clamp(2.4rem,5vw,4.9rem)] leading-[0.94] tracking-[-0.045em] text-[var(--ink)]">
              Your life, in signal.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-muted)] sm:text-lg">
              A useful read on what is shaping your days—without turning every
              day into a scorecard.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <TimeRangeControl value={range} onChange={setHomeRange} compact />
            <Button variant="secondary" onClick={() => setAiOpen(true)}>
              <Sparkles className="size-4" aria-hidden="true" />
              Build with AI
            </Button>
            <Button onClick={() => openQuickLog()}>
              <Plus className="size-4" aria-hidden="true" />
              Log signal
            </Button>
          </div>
        </header>

        <SummaryStrip summary={model.summary} />
        <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(19rem,0.72fr)]">
          <RhythmPanel data={model.rhythmSeries} />
          <TodayPanel
            trackers={model.trackers}
            entries={state.entries}
            timezone={state.preferences.timezone}
            now={renderedAt}
            onCapture={captureToday}
          />
        </section>
        <InsightFeed candidates={model.insightCandidates} />
        <TrackerGallery
          trackers={model.trackers}
          entries={state.entries}
          range={range}
          action={
            <Button variant="secondary" onClick={openCreateTracker}>
              <Plus className="size-4" aria-hidden="true" />
              New tracker
            </Button>
          }
        />
        <DashboardGallery
          dashboards={state.dashboards}
          action={
            <Button variant="secondary" onClick={() => setAiOpen(true)}>
              <Sparkles className="size-4" aria-hidden="true" />
              Generate dashboard
            </Button>
          }
        />
      </div>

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
