"use client";

import {
  Beaker,
  CalendarRange,
  CheckCircle2,
  Gauge,
  Plus,
} from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { useShell } from "@/components/app/app-shell";
import { AnnotationDialog } from "@/components/lab/annotation-dialog";
import { ExperimentDialog } from "@/components/lab/experiment-dialog";
import { SloDialog } from "@/components/lab/slo-dialog";
import { Button } from "@/components/ui/button";
import {
  evaluateExperiment,
  evaluateSlo,
} from "@/domain";

export function LabPage() {
  const { state, updateExperiment } = useApp();
  const { notify } = useShell();
  const [annotationOpen, setAnnotationOpen] = useState(false);
  const [experimentOpen, setExperimentOpen] = useState(false);
  const [sloOpen, setSloOpen] = useState(false);

  return (
    <>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header>
          <p className="eyebrow">Context and inquiry</p>
          <h1 className="mt-3 font-display text-[clamp(2.7rem,6vw,5.5rem)] leading-[0.94] tracking-[-0.045em] text-[var(--ink)]">
            Personal lab.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-muted)]">
            Explain unusual periods, pre-register questions, and use error
            budgets instead of demanding perfection.
          </p>
        </header>

        <section className="mt-10">
          <SectionHeader
            icon={<CalendarRange className="size-5" aria-hidden="true" />}
            title="Life context"
            description="Annotations appear on tracker charts and can be excluded from personal baselines."
            action={
              <Button variant="secondary" onClick={() => setAnnotationOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                Add context
              </Button>
            }
          />
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {state.annotations.map((annotation) => (
              <article key={annotation.id} className="panel p-5">
                <span
                  className="block h-1.5 w-12 rounded-full"
                  style={{ backgroundColor: annotation.color }}
                />
                <h3 className="mt-5 text-base font-semibold text-[var(--ink)]">
                  {annotation.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--ink-faint)]">
                  {annotation.startDate}
                  {annotation.endDate ? ` — ${annotation.endDate}` : ""}
                </p>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
                  {annotation.note || annotation.category}
                </p>
                {annotation.excludeFromBaselines ? (
                  <span className="mt-4 inline-flex rounded-full bg-[var(--paper-raised)] px-2.5 py-1 text-[0.68rem] font-semibold text-[var(--ink-muted)]">
                    Excluded from baselines
                  </span>
                ) : null}
              </article>
            ))}
            {!state.annotations.length ? (
              <EmptyCard text="No life context recorded yet." />
            ) : null}
          </div>
        </section>

        <section className="mt-12">
          <SectionHeader
            icon={<Beaker className="size-5" aria-hidden="true" />}
            title="Experiments"
            description="Store the hypothesis before the outcome window closes."
            action={
              <Button variant="secondary" onClick={() => setExperimentOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                New experiment
              </Button>
            }
          />
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {state.experiments.map((experiment) => {
              const tracker = state.trackers.find(
                (candidate) => candidate.id === experiment.trackerId,
              );
              const outcome = tracker
                ? experiment.outcome ??
                  evaluateExperiment(experiment, tracker, state.entries)
                : null;
              return (
                <article key={experiment.id} className="panel p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="eyebrow">{experiment.status}</p>
                      <h3 className="mt-2 font-display text-2xl text-[var(--ink)]">
                        {experiment.title}
                      </h3>
                    </div>
                    {outcome ? (
                      <span className="rounded-full bg-[var(--paper-raised)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)]">
                        {outcome.status}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
                    {experiment.hypothesis}
                  </p>
                  <p className="mt-4 text-xs text-[var(--ink-faint)]">
                    {experiment.startDate} — {experiment.endDate} ·{" "}
                    {experiment.baselineDays}-day baseline
                  </p>
                  {outcome ? (
                    <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {outcome.summary}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[var(--ink-faint)]">
                        Baseline n={outcome.baselineSamples}; trial n=
                        {outcome.experimentSamples}
                        {outcome.changePercent !== null
                          ? `; change ${outcome.changePercent > 0 ? "+" : ""}${outcome.changePercent}%`
                          : ""}
                      </p>
                      {!experiment.outcome ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="mt-3"
                          onClick={() => {
                            updateExperiment(experiment.id, {
                              outcome,
                              status: "completed",
                            });
                            notify("Experiment result saved");
                          }}
                        >
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                          Save result
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
            {!state.experiments.length ? (
              <EmptyCard text="No experiments pre-registered yet." />
            ) : null}
          </div>
        </section>

        <section className="mt-12">
          <SectionHeader
            icon={<Gauge className="size-5" aria-hidden="true" />}
            title="Personal SLOs"
            description="Measure reliability across periods and spend an explicit error budget."
            action={
              <Button variant="secondary" onClick={() => setSloOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                New SLO
              </Button>
            }
          />
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {state.slos.map((slo) => {
              const tracker = state.trackers.find(
                (candidate) => candidate.id === slo.trackerId,
              );
              const evaluation = tracker
                ? evaluateSlo(
                    slo,
                    tracker,
                    state.entries,
                    new Date(),
                    state.preferences.weekStartsOn,
                  )
                : null;
              return (
                <article key={slo.id} className="panel p-5">
                  <p className="eyebrow">{evaluation?.status ?? "unavailable"}</p>
                  <h3 className="mt-2 font-display text-2xl text-[var(--ink)]">
                    {slo.title}
                  </h3>
                  <p className="mt-4 font-mono text-3xl font-semibold text-[var(--ink)]">
                    {evaluation?.successRate ?? 0}%
                  </p>
                  <p className="mt-2 text-xs leading-5 text-[var(--ink-faint)]">
                    {evaluation
                      ? `${evaluation.successfulPeriods}/${evaluation.evaluatedPeriods} evaluated periods · error budget ${evaluation.remainingErrorBudget}`
                      : "Tracker unavailable"}
                  </p>
                </article>
              );
            })}
            {!state.slos.length ? (
              <EmptyCard text="No personal SLOs yet." />
            ) : null}
          </div>
        </section>
      </div>

      {annotationOpen ? (
        <AnnotationDialog
          open
          onClose={() => setAnnotationOpen(false)}
          onSaved={notify}
        />
      ) : null}
      {experimentOpen ? (
        <ExperimentDialog
          open
          onClose={() => setExperimentOpen(false)}
          onSaved={notify}
        />
      ) : null}
      {sloOpen ? (
        <SloDialog
          open
          onClose={() => setSloOpen(false)}
          onSaved={notify}
        />
      ) : null}
    </>
  );
}

function SectionHeader({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--paper)] text-[var(--ink-muted)]">
          {icon}
        </span>
        <div>
          <h2 className="font-display text-3xl text-[var(--ink)]">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--ink-muted)]">
            {description}
          </p>
        </div>
      </div>
      {action}
    </div>
  );
}

function EmptyCard({ text }: { text: string }) {
  return (
    <article className="grid min-h-40 place-items-center rounded-2xl border border-dashed border-[var(--line-strong)] p-6 text-center text-sm text-[var(--ink-muted)]">
      {text}
    </article>
  );
}
