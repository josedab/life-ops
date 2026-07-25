"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Download,
  Minus,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { useShell } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import {
  buildWeeklyReview,
  weeklyReviewToMarkdown,
} from "@/domain";
import { downloadTextFile } from "@/lib/utils";

export function WeeklyReviewPage() {
  const { state, saveWeeklyReview } = useApp();
  const { notify } = useShell();
  const existing = state.weeklyReviews.toSorted((a, b) =>
    b.weekStart.localeCompare(a.weekStart),
  )[0];
  const generated = useMemo(
    () =>
      buildWeeklyReview({
        trackers: state.trackers,
        entries: state.entries,
        annotations: state.annotations,
        existing,
        weekStartsOn: state.preferences.weekStartsOn,
      }),
    [
      existing,
      state.annotations,
      state.entries,
      state.preferences.weekStartsOn,
      state.trackers,
    ],
  );
  const [reflection, setReflection] = useState(
    generated.reflection ?? "",
  );
  const [nextIntention, setNextIntention] = useState(
    generated.nextIntention ?? "",
  );

  function save() {
    saveWeeklyReview({
      ...generated,
      reflection: reflection.trim() || undefined,
      nextIntention: nextIntention.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    notify("Weekly review saved");
  }

  function exportMarkdown() {
    const review = {
      ...generated,
      reflection: reflection.trim() || undefined,
      nextIntention: nextIntention.trim() || undefined,
    };
    downloadTextFile(
      `lifeops-review-${review.weekStart}.md`,
      weeklyReviewToMarkdown(review),
      "text/markdown",
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="flex flex-col gap-5 border-b border-[var(--line)] pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">
            {generated.weekStart} — {generated.weekEnd}
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.7rem,6vw,5.5rem)] leading-[0.94] tracking-[-0.045em] text-[var(--ink)]">
            Your week, honestly.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-muted)]">
            Locally computed facts, one cautious pattern, and one intention.
            Ninety seconds is enough.
          </p>
        </div>
        <Button variant="secondary" onClick={exportMarkdown}>
          <Download className="size-4" aria-hidden="true" />
          Export Markdown
        </Button>
      </header>

      {generated.metrics.length ? (
        <section className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {generated.metrics.slice(0, 6).map((metric) => (
            <article key={metric.trackerId} className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                    {metric.trackerName}
                  </p>
                  <p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.05em] text-[var(--ink)]">
                    {metric.current}
                    {metric.unit ? (
                      <span className="ml-1 text-sm text-[var(--ink-faint)]">
                        {metric.unit}
                      </span>
                    ) : null}
                  </p>
                </div>
                {metric.direction === "up" ? (
                  <ArrowUpRight
                    className="size-5 text-[var(--success)]"
                    aria-label="Above baseline"
                  />
                ) : metric.direction === "down" ? (
                  <ArrowDownRight
                    className="size-5 text-[var(--warning)]"
                    aria-label="Below baseline"
                  />
                ) : (
                  <Minus
                    className="size-5 text-[var(--ink-faint)]"
                    aria-label="Near baseline"
                  />
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-[var(--ink-faint)]">
                {metric.changePercent === null
                  ? "A four-week baseline is still forming."
                  : `${metric.changePercent > 0 ? "+" : ""}${metric.changePercent}% versus the recent weekly baseline.`}
              </p>
              {metric.adherencePercent !== null ? (
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-[var(--ink-faint)]">
                    <span>Goal adherence</span>
                    <span>{metric.adherencePercent}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--paper-raised)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-strong)]"
                      style={{ width: `${metric.adherencePercent}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </article>
          ))}
        </section>
      ) : (
        <section className="panel mt-6 p-8 text-center">
          <p className="font-display text-3xl text-[var(--ink)]">
            No signals this week
          </p>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Nothing is graded. The next useful signal can be small.
          </p>
        </section>
      )}

      <section className="mt-6 grid gap-3 lg:grid-cols-3">
        {generated.insights.map((insight) => (
          <article key={`${insight.kind}-${insight.title}`} className="panel p-5">
            <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--ink)]">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <p className="mt-5 font-display text-2xl leading-tight text-[var(--ink)]">
              {insight.title}
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
              {insight.body}
            </p>
            <p className="mt-4 border-t border-[var(--line)] pt-3 text-xs leading-5 text-[var(--ink-faint)]">
              {insight.evidence} · {insight.confidence} confidence ·
              observational, not causal
            </p>
          </article>
        ))}
      </section>

      <section className="panel mt-6 p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="weekly-reflection">
              What made this week easier or harder?
            </label>
            <textarea
              id="weekly-reflection"
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              className="form-input mt-2 min-h-36 resize-y py-3"
              placeholder="One honest sentence is enough."
            />
          </div>
          <div>
            <label className="field-label" htmlFor="weekly-intention">
              What is one intention for next week?
            </label>
            <textarea
              id="weekly-intention"
              value={nextIntention}
              onChange={(event) => setNextIntention(event.target.value)}
              className="form-input mt-2 min-h-36 resize-y py-3"
              placeholder="When X happens, I will do Y."
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={save}>
            <Check className="size-4" aria-hidden="true" />
            Save weekly review
          </Button>
        </div>
      </section>
    </div>
  );
}
