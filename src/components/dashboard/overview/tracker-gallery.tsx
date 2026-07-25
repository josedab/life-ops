import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { SectionHeading } from "@/components/dashboard/overview/section-heading";
import { TrackerIcon } from "@/components/tracker/tracker-icon";
import type { TimeRange, Tracker, TrackerEntry } from "@/domain";
import { getTrackerField, getTrackerStats } from "@/domain/analytics";
import { formatFieldValue } from "@/lib/utils";

export function TrackerGallery({
  trackers,
  entries,
  range,
  action,
}: {
  trackers: Tracker[];
  entries: TrackerEntry[];
  range: TimeRange;
  action: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <SectionHeading
        eyebrow="Your instruments"
        title="Trackers"
        action={action}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {trackers.map((tracker) => (
          <TrackerCard
            key={tracker.id}
            tracker={tracker}
            entries={entries}
            range={range}
          />
        ))}
      </div>
    </section>
  );
}

function TrackerCard({
  tracker,
  entries,
  range,
}: {
  tracker: Tracker;
  entries: TrackerEntry[];
  range: TimeRange;
}) {
  const stats = getTrackerStats(tracker, entries, range);
  const field = getTrackerField(tracker);
  const value =
    tracker.kind === "habit" || tracker.kind === "checklist"
      ? `${Math.round(stats.completionRate)}%`
      : tracker.kind === "duration" || tracker.kind === "quantity"
        ? formatFieldValue(stats.total, field)
        : formatFieldValue(stats.average, field);
  return (
    <Link
      href={`/trackers/${tracker.id}`}
      className="group rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 transition-[transform,border-color,box-shadow] hover:-translate-y-1 hover:border-[var(--ink-muted)] hover:shadow-[0_16px_40px_rgba(16,20,19,0.08)]"
    >
      <div className="flex items-start justify-between gap-4">
        <span
          className="grid size-11 place-items-center rounded-xl"
          style={{
            color: tracker.color,
            backgroundColor: `color-mix(in srgb, ${tracker.color} 13%, transparent)`,
          }}
        >
          <TrackerIcon name={tracker.icon} className="size-5" aria-hidden="true" />
        </span>
        <ArrowRight
          className="size-4 text-[var(--ink-faint)] transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
      <h3 className="mt-6 text-sm font-semibold text-[var(--ink)]">
        {tracker.name}
      </h3>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.04em] text-[var(--ink)]">
        {value}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4 text-xs text-[var(--ink-faint)]">
        <span>{tracker.category}</span>
        <span>{stats.currentStreak} day rhythm</span>
      </div>
    </Link>
  );
}
