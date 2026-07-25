import {
  Clock3,
  Flame,
  Radio,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import type { OverviewSummary } from "@/application/overview/build-overview-model";
import { formatDuration } from "@/lib/utils";

export function SummaryStrip({ summary }: { summary: OverviewSummary }) {
  return (
    <section
      className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Life summary"
    >
      <MetricCard
        label="Consistency"
        value={`${Math.round(summary.consistency)}%`}
        detail={`${summary.signalCount} signals in this range`}
        icon={<Radio className="size-4" aria-hidden="true" />}
        trend={summary.consistency >= 60 ? "steady" : "soft"}
      />
      <MetricCard
        label="Strongest rhythm"
        value={`${summary.longestCurrentStreak} days`}
        detail="Current cross-tracker streak"
        icon={<Flame className="size-4" aria-hidden="true" />}
        trend="steady"
      />
      <MetricCard
        label="Time invested"
        value={formatDuration(summary.timeMinutes)}
        detail="Duration-based trackers"
        icon={<Clock3 className="size-4" aria-hidden="true" />}
        trend="neutral"
      />
      <MetricCard
        label={summary.subjectiveLabel}
        value={
          summary.subjectiveAverage
            ? summary.subjectiveAverage.toFixed(1)
            : "—"
        }
        detail="Average subjective check-in"
        icon={<Sparkles className="size-4" aria-hidden="true" />}
        trend={summary.subjectiveAverage >= 7 ? "steady" : "neutral"}
      />
    </section>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  trend,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  trend: "steady" | "soft" | "neutral";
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
      <div className="mt-3 flex items-center gap-2 text-xs text-[var(--ink-faint)]">
        {trend === "steady" ? (
          <TrendingUp className="size-3.5 text-[var(--success)]" aria-hidden="true" />
        ) : trend === "soft" ? (
          <TrendingDown className="size-3.5 text-[var(--warning)]" aria-hidden="true" />
        ) : (
          <span className="size-1.5 rounded-full bg-[var(--ink-faint)]" />
        )}
        {detail}
      </div>
    </article>
  );
}
