"use client";

import { ArrowRight, Database, Sparkles } from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { STARTER_BUNDLES } from "@/lib/starter-bundles";

export function OnboardingDialog() {
  const {
    state,
    startCleanWorkspace,
    startWorkspaceFromTemplate,
    resetDemo,
  } = useApp();
  const [starting, setStarting] = useState<string | null>(null);

  async function start(label: string, action: () => Promise<void>) {
    setStarting(label);
    try {
      await action();
    } catch {
      setStarting(null);
    }
  }

  return (
    <Modal
      open={state.preferences.onboarding === "pending"}
      onClose={() => undefined}
      title="Choose how to begin"
      description="LifeOps can open as a guided clean workspace or as a populated demo. Demo data is never mixed into a clean workspace."
      size="xl"
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-[var(--line-strong)] bg-[var(--paper-raised)] p-5">
          <span className="grid size-11 place-items-center rounded-xl bg-[var(--ink)] text-[var(--accent)]">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 font-display text-3xl text-[var(--ink)]">
            Start with a small system
          </h3>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            Pick one intentional bundle. You can edit or remove every tracker
            later.
          </p>
          <div className="mt-5 space-y-2">
            {STARTER_BUNDLES.map((bundle) => (
              <button
                key={bundle.id}
                type="button"
                onClick={() =>
                  void start(bundle.id, () =>
                    startWorkspaceFromTemplate(bundle.id),
                  )
                }
                disabled={Boolean(starting)}
                className="group flex w-full cursor-pointer items-center gap-4 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-left hover:border-[var(--ink-muted)]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[var(--ink)]">
                    {bundle.title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-[var(--ink-faint)]">
                    {bundle.description}
                  </span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-[var(--ink-faint)] transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            className="mt-4 w-full"
            onClick={() => void start("clean", startCleanWorkspace)}
            disabled={Boolean(starting)}
          >
            {starting === "clean" ? "Creating workspace…" : "Start completely empty"}
          </Button>
        </section>

        <section className="flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
          <span className="grid size-11 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--ink)]">
            <Database className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 font-display text-3xl text-[var(--ink)]">
            Explore the demo
          </h3>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            Load a fictional 90-day workspace to inspect dashboards,
            correlations, logging, sharing, and editing before deciding what to
            track.
          </p>
          <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4 text-xs leading-5 text-[var(--ink-muted)]">
            Demo trackers are clearly labeled by the onboarding mode and can be
            replaced at any time from Data & privacy.
          </div>
          <Button
            className="mt-auto w-full"
            onClick={() => void start("demo", resetDemo)}
            disabled={Boolean(starting)}
          >
            {starting === "demo" ? "Loading demo…" : "Explore with demo data"}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </section>
      </div>
    </Modal>
  );
}
