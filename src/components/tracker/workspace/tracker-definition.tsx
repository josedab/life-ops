import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Tracker, TrackerField } from "@/domain";
import { titleCase } from "@/lib/utils";

export function TrackerDefinition({
  tracker,
  field,
  onBuildDashboard,
}: {
  tracker: Tracker;
  field?: TrackerField;
  onBuildDashboard: () => void;
}) {
  return (
    <article className="panel p-5 sm:p-6">
      <p className="eyebrow">Goal & schema</p>
      <h2 className="mt-3 font-display text-3xl text-[var(--ink)]">
        What counts here
      </h2>
      {tracker.goal ? (
        <div className="mt-6 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
            Current goal
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
            {titleCase(tracker.goal.direction)} {tracker.goal.target}
            {field?.unit ? ` ${field.unit}` : ""} per {tracker.goal.period}
            {tracker.goal.max ? ` to ${tracker.goal.max}` : ""}
          </p>
        </div>
      ) : (
        <p className="mt-5 text-sm leading-6 text-[var(--ink-muted)]">
          This tracker is observational; no goal is attached.
        </p>
      )}

      {tracker.implementationIntention ? (
        <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
            Implementation intention
          </p>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            When {tracker.implementationIntention.cue}, I will{" "}
            {tracker.implementationIntention.action}.
          </p>
        </div>
      ) : null}

      <div className="mt-6 space-y-2">
        {tracker.fields.map((item) => (
          <div
            key={item.id}
            className="flex min-h-12 items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-3"
          >
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                {item.label}
              </p>
              <p className="text-xs capitalize text-[var(--ink-faint)]">
                {item.type.replace("_", " ")}
              </p>
            </div>
            {item.id === tracker.primaryFieldId ? (
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[0.65rem] font-semibold text-[var(--ink)]">
                Primary
              </span>
            ) : null}
          </div>
        ))}
      </div>

      <Button
        variant="secondary"
        className="mt-6 w-full"
        onClick={onBuildDashboard}
      >
        <Sparkles className="size-4" aria-hidden="true" />
        Build a dashboard from this
      </Button>
    </article>
  );
}
