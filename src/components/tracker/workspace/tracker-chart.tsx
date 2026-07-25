"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, parseISO } from "date-fns";

import type {
  Annotation,
  SeriesPoint,
  Tracker,
  TrackerEntry,
  TrackerField,
} from "@/domain";
import { formatFieldValue } from "@/lib/utils";

export function TrackerChart({
  tracker,
  field,
  series,
  entries,
  annotations,
}: {
  tracker: Tracker;
  field?: TrackerField;
  series: SeriesPoint[];
  entries: TrackerEntry[];
  annotations: Annotation[];
}) {
  if (tracker.kind === "journal") {
    return (
      <JournalTimeline entries={entries} fieldId={tracker.primaryFieldId} />
    );
  }
  const annotationBands = annotations
    .filter(
      (annotation) =>
        (!annotation.trackerIds?.length ||
          annotation.trackerIds.includes(tracker.id)) &&
        series.some(
          (point) =>
            point.date >= annotation.startDate &&
            point.date <= (annotation.endDate ?? annotation.startDate),
        ),
    )
    .map((annotation) => ({
      annotation,
      x1:
        series.find((point) => point.date >= annotation.startDate)?.label ??
        series[0]?.label,
      x2:
        series
          .toReversed()
          .find(
            (point) =>
              point.date <= (annotation.endDate ?? annotation.startDate),
          )?.label ?? series.at(-1)?.label,
    }));

  return (
    <div className="h-[22rem] px-2 pb-3 pt-5 sm:px-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={series}
          margin={{ top: 10, right: 12, bottom: 0, left: -8 }}
        >
          <defs>
            <linearGradient
              id={`tracker-${tracker.id}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={tracker.color} stopOpacity={0.26} />
              <stop
                offset="100%"
                stopColor={tracker.color}
                stopOpacity={0.02}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            minTickGap={26}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={44}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              border: "1px solid var(--line-strong)",
              borderRadius: 12,
              background: "var(--paper)",
              color: "var(--ink)",
            }}
            formatter={(value) => [
              formatFieldValue(Number(value), field),
              field?.label ?? "Value",
            ]}
          />
          {tracker.goal?.type === "target" ? (
            <ReferenceLine
              y={tracker.goal.target}
              stroke="var(--ink-faint)"
              strokeDasharray="4 4"
            />
          ) : null}
          {annotationBands.map(({ annotation, x1, x2 }) =>
            x1 && x2 ? (
              <ReferenceArea
                key={annotation.id}
                x1={x1}
                x2={x2}
                fill={annotation.color}
                fillOpacity={0.1}
                stroke={annotation.color}
                strokeOpacity={0.45}
                label={{
                  value: annotation.title,
                  fill: "var(--ink-faint)",
                  fontSize: 9,
                  position: "insideTop",
                }}
              />
            ) : null,
          )}
          <Area
            type="monotone"
            dataKey="value"
            stroke={tracker.color}
            strokeWidth={2.5}
            fill={`url(#tracker-${tracker.id})`}
            activeDot={{ r: 5, fill: tracker.color }}
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function JournalTimeline({
  entries,
  fieldId,
}: {
  entries: TrackerEntry[];
  fieldId: string;
}) {
  return (
    <div className="h-[22rem] overflow-y-auto px-5 py-3 sm:px-6">
      {entries.length ? (
        <div className="divide-y divide-[var(--line)]">
          {entries.map((entry) => (
            <article key={entry.id} className="py-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                {format(parseISO(entry.occurredAt), "EEEE, d MMMM")}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-muted)]">
                {String(entry.values[fieldId] ?? entry.note ?? "")}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid h-full place-items-center text-sm text-[var(--ink-muted)]">
          Reflections will appear here.
        </div>
      )}
    </div>
  );
}
