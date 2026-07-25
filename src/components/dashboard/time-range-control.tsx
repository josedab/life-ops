"use client";

import type { TimeRange } from "@/lib/domain";
import { cn } from "@/lib/utils";

const options: Array<{ value: TimeRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "year", label: "Year" },
  { value: "all", label: "All" },
];

export function TimeRangeControl({
  value,
  onChange,
  compact = false,
}: {
  value: TimeRange;
  onChange: (value: TimeRange) => void;
  compact?: boolean;
}) {
  return (
    <div
      className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--paper)] p-1"
      aria-label="Time range"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-9 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors",
            value === option.value
              ? "bg-[var(--ink)] text-[var(--paper)]"
              : "text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]",
            compact && option.value === "year" && "hidden sm:block",
            compact && option.value === "all" && "hidden md:block",
          )}
          aria-pressed={value === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
