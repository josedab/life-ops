"use client";

import type { DashboardWidget } from "@/lib/domain";

export function NoteWidget({ widget }: { widget: DashboardWidget }) {
  return (
    <div className="flex h-full flex-col justify-center p-6">
      <p className="font-display text-[clamp(1.4rem,2.4vw,2.25rem)] leading-tight text-[var(--ink)]">
        {widget.text || "Use this panel to add context to the numbers."}
      </p>
      {widget.description ? (
        <p className="mt-4 text-sm leading-6 text-[var(--ink-muted)]">
          {widget.description}
        </p>
      ) : null}
    </div>
  );
}
