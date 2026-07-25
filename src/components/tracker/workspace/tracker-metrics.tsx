import {
  CalendarCheck2,
  Clock3,
  ListChecks,
  Target,
} from "lucide-react";
import { format, parseISO } from "date-fns";

import type { Tracker, TrackerEntry, TrackerField } from "@/domain";
import type { TrackerStats } from "@/domain/analytics";
import { formatCompactNumber, formatFieldValue } from "@/lib/utils";

export function TrackerMetrics({
  tracker,
  field,
  stats,
  entries,
  rangeLabel,
}: {
  tracker: Tracker;
  field?: TrackerField;
  stats: TrackerStats;
  entries: TrackerEntry[];
  rangeLabel: string;
}) {
  const primaryMetric =
    tracker.kind === "rating"
      ? stats.average
      : tracker.kind === "habit" || tracker.kind === "checklist"
        ? stats.completionRate
        : stats.total;
  return (
    <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <TrackerMetric
        icon={<Target className="size-4" aria-hidden="true" />}
        label={
          tracker.kind === "rating"
            ? "Average"
            : tracker.kind === "habit" || tracker.kind === "checklist"
              ? "Attainment"
              : "Total"
        }
        value={
          tracker.kind === "habit" || tracker.kind === "checklist"
            ? `${Math.round(primaryMetric)}%`
            : formatFieldValue(primaryMetric, field)
        }
        detail={`Across the selected ${rangeLabel} range`}
      />
      <TrackerMetric
        icon={<ListChecks className="size-4" aria-hidden="true" />}
        label="Entries"
        value={formatCompactNumber(entries.length)}
        detail={`${stats.activeDays} active days · ${Math.round(stats.coverageRate)}% coverage`}
      />
      <TrackerMetric
        icon={<CalendarCheck2 className="size-4" aria-hidden="true" />}
        label="Current rhythm"
        value={`${stats.currentStreak} days`}
        detail={`Best run ${stats.bestStreak} days`}
      />
      <TrackerMetric
        icon={<Clock3 className="size-4" aria-hidden="true" />}
        label="Latest"
        value={stats.latest ? formatFieldValue(stats.latest, field) : "No value"}
        detail={
          entries[0]
            ? format(parseISO(entries[0].occurredAt), "d MMM, HH:mm")
            : "Log the first signal"
        }
      />
    </section>
  );
}

function TrackerMetric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="panel p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[var(--ink-faint)]">
          {label}
        </p>
        <span className="grid size-8 place-items-center rounded-lg bg-[var(--paper-raised)] text-[var(--ink-muted)]">
          {icon}
        </span>
      </div>
      <p className="mt-5 font-mono text-[2rem] font-semibold leading-none tracking-[-0.055em] text-[var(--ink)]">
        {value}
      </p>
      <p className="mt-3 text-xs text-[var(--ink-faint)]">{detail}</p>
    </article>
  );
}
