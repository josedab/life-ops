import { Check, Circle } from "lucide-react";

import { TrackerIcon } from "@/components/tracker/tracker-icon";
import type { Tracker, TrackerEntry } from "@/domain";
import { trackerHasEntryToday } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export function TodayPanel({
  trackers,
  entries,
  timezone,
  now,
  onCapture,
}: {
  trackers: Tracker[];
  entries: TrackerEntry[];
  timezone: string;
  now: Date;
  onCapture: (tracker: Tracker, captured: boolean) => void;
}) {
  const visible = trackers.slice(0, 6);
  return (
    <article className="panel">
      <div className="border-b border-[var(--line)] px-5 py-5">
        <p className="eyebrow">Today</p>
        <div className="mt-2 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl text-[var(--ink)]">
            Keep it light
          </h2>
          <span className="font-mono text-xs text-[var(--ink-faint)]">
            {
              visible.filter((tracker) =>
                trackerHasEntryToday(tracker.id, entries, now, timezone),
              ).length
            }
            /{visible.length}
          </span>
        </div>
      </div>
      <div className="divide-y divide-[var(--line)] px-5">
        {visible.map((tracker) => {
          const captured = trackerHasEntryToday(
            tracker.id,
            entries,
            now,
            timezone,
          );
          return (
            <button
              key={tracker.id}
              type="button"
              onClick={() => onCapture(tracker, captured)}
              className="group flex min-h-[4.65rem] w-full cursor-pointer items-center gap-3 text-left"
            >
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl"
                style={{
                  color: tracker.color,
                  backgroundColor: `color-mix(in srgb, ${tracker.color} 13%, transparent)`,
                }}
              >
                <TrackerIcon
                  name={tracker.icon}
                  className="size-[1.1rem]"
                  aria-hidden="true"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                  {tracker.name}
                </span>
                <span className="mt-0.5 block truncate text-xs text-[var(--ink-faint)]">
                  {captured ? "Captured today" : "No signal yet"}
                </span>
              </span>
              <span
                className={cn(
                  "grid size-8 place-items-center rounded-full border transition-colors",
                  captured
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--accent)]"
                    : "border-[var(--line-strong)] text-transparent group-hover:border-[var(--ink-muted)]",
                )}
              >
                {captured ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Circle className="size-4" aria-hidden="true" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );
}
