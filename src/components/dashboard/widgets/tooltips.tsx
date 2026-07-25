"use client";

import { format, parseISO } from "date-fns";

import type { getTrackerField } from "@/lib/analytics";
import type { Tracker } from "@/lib/domain";
import { formatFieldValue } from "@/lib/utils";

/** Shared recharts tooltip container styling used across widget charts. */
export function tooltipStyle() {
  return {
    border: "1px solid var(--line-strong)",
    borderRadius: 12,
    background: "var(--paper)",
    color: "var(--ink)",
    boxShadow: "0 12px 30px rgba(16,20,19,.12)",
  };
}

export function ValueTooltip({
  active,
  payload,
  label,
  field,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  field?: ReturnType<typeof getTrackerField>;
}) {
  if (!active || !payload?.length) {
    return null;
  }
  const value = Number(payload[0].value ?? 0);
  return (
    <div style={tooltipStyle()} className="px-3 py-2 text-xs">
      <p className="text-[var(--ink-faint)]">{label}</p>
      <p className="mt-1 font-mono font-semibold text-[var(--ink)]">
        {formatFieldValue(value, field)}
      </p>
    </div>
  );
}

export function SimpleTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }
  return (
    <div style={tooltipStyle()} className="px-3 py-2 text-xs">
      <p className="text-[var(--ink-faint)]">{label}</p>
      <p className="mt-1 font-mono font-semibold text-[var(--ink)]">
        {payload[0].value} entries
      </p>
    </div>
  );
}

export function CorrelationTooltip({
  active,
  payload,
  primary,
  secondary,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { x: number; y: number; date: string } }>;
  primary: Tracker;
  secondary: Tracker;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }
  return (
    <div style={tooltipStyle()} className="px-3 py-2 text-xs">
      <p className="text-[var(--ink-faint)]">
        {format(parseISO(point.date), "d MMM yyyy")}
      </p>
      <p className="mt-1 text-[var(--ink)]">
        {primary.name}:{" "}
        <span className="font-mono font-semibold">{point.x}</span>
      </p>
      <p className="text-[var(--ink)]">
        {secondary.name}:{" "}
        <span className="font-mono font-semibold">{point.y}</span>
      </p>
    </div>
  );
}
