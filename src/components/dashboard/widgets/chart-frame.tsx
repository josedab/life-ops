"use client";

import { Circle } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Shared layout wrapper for chart-based widgets. Renders the chart and
 * exposes a screen-reader-only summary describing what the chart shows.
 */
export function ChartFrame({
  children,
  summary,
}: {
  children: ReactNode;
  summary: string;
}) {
  return (
    <div className="h-full min-h-0 px-2 pb-3 pt-4">
      {children}
      <p className="sr-only">{summary}</p>
    </div>
  );
}

/** Shared placeholder shown when a widget cannot yet render useful content. */
export function EmptyWidget({ message }: { message: string }) {
  return (
    <div className="grid h-full place-items-center p-5 text-center">
      <div>
        <span className="mx-auto grid size-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--paper-raised)] text-[var(--ink-faint)]">
          <Circle className="size-3.5" aria-hidden="true" />
        </span>
        <p className="mt-3 max-w-xs text-xs leading-5 text-[var(--ink-muted)]">
          {message}
        </p>
      </div>
    </div>
  );
}
