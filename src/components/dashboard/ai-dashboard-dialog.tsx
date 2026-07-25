"use client";

import {
  ArrowRight,
  Bot,
  Check,
  LoaderCircle,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  generateDashboardLocally,
  generatedDashboardPlanSchema,
  materializeDashboardPlan,
  type GeneratedDashboardPlan,
} from "@/lib/dashboard-generator";
import { cn } from "@/lib/utils";
import { filterAIEligibleTrackers } from "@/lib/ai-privacy";

const EXAMPLES = [
  "Show me how sleep, training, and mood move together",
  "A simple weekly dashboard for study and reading",
  "Build a detailed whole-life review with recent signals",
];

export function AIDashboardDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
}) {
  const { state, createDashboard, appendAIAudit } = useApp();
  const router = useRouter();
  const [prompt, setPrompt] = useState(EXAMPLES[0]);
  const [plan, setPlan] = useState<GeneratedDashboardPlan | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    if (prompt.trim().length < 3) {
      setError("Describe the view you want to create.");
      return;
    }
    if (!state.trackers.length) {
      setError("Create at least one tracker first.");
      return;
    }

    setLoading(true);
    setError(null);
    setWarning(null);
    try {
      const response = await fetch("/api/ai/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          trackers: filterAIEligibleTrackers(state.trackers),
        }),
      });
      if (!response.ok) {
        throw new Error("Generation request failed");
      }
      const payload = (await response.json()) as {
        plan: unknown;
        source: string;
        warning?: string;
      };
      setPlan(generatedDashboardPlanSchema.parse(payload.plan));
      setSource(payload.source);
      setWarning(payload.warning ?? null);
    } catch {
      setPlan(generateDashboardLocally(prompt, state.trackers));
      setSource("local-client-fallback");
      setWarning(
        "The generation route was unavailable, so this draft was created entirely in your browser.",
      );
    } finally {
      setLoading(false);
    }
  }

  function create() {
    if (!plan) {
      return;
    }
    const dashboard = createDashboard(materializeDashboardPlan(plan));
    appendAIAudit({
      capability: "dashboard_plan",
      privacyTier: source === "ai-gateway" ? "schema_only" : "local",
      source: source === "ai-gateway" ? "ai_gateway" : "local",
      trackerIds: plan.widgets
        .flatMap((widget) => [
          widget.trackerId,
          widget.secondaryTrackerId,
        ])
        .filter((id): id is string => Boolean(id)),
      sentFields:
        source === "ai-gateway"
          ? ["prompt", "tracker definitions"]
          : [],
      warning: warning ?? undefined,
    });
    onCreated?.(`${dashboard.title} created`);
    onClose();
    router.push(`/dashboards/${dashboard.id}`);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? "Review the dashboard plan" : "Create with AI"}
      description={
        plan
          ? "Nothing is committed yet. Review the proposed panels, then edit the result on the canvas."
          : "Describe the questions the dashboard should answer. Tracker semantics handle the queries and chart choices."
      }
      size="xl"
      footer={
        plan ? (
          <>
            <Button variant="ghost" onClick={() => setPlan(null)}>
              Revise prompt
            </Button>
            <Button onClick={create}>
              Create dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={generate} disabled={loading}>
              {loading ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Sparkles className="size-4" aria-hidden="true" />
              )}
              {loading ? "Planning…" : "Generate plan"}
            </Button>
          </>
        )
      }
    >
      {plan ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_0.75fr]">
          <section>
            <div
              className="rounded-2xl border border-[var(--line)] p-6"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${plan.accent} 16%, var(--paper)), var(--paper))`,
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="eyebrow">{plan.category}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold",
                    source === "ai-gateway"
                      ? "border-[#b8a9e8] bg-[#eee9ff] text-[#4d3a8c]"
                      : "border-[var(--line-strong)] bg-[var(--paper)] text-[var(--ink-muted)]",
                  )}
                >
                  {source === "ai-gateway" ? (
                    <Bot className="size-3.5" aria-hidden="true" />
                  ) : (
                    <LockKeyhole className="size-3.5" aria-hidden="true" />
                  )}
                  {source === "ai-gateway"
                    ? "AI Gateway"
                    : "Private local planner"}
                </span>
              </div>
              <h3 className="mt-5 font-display text-3xl text-[var(--ink)]">
                {plan.title}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ink-muted)]">
                {plan.description}
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {plan.widgets.map((widget, index) => (
                <article
                  key={`${widget.type}-${widget.title}-${index}`}
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {widget.title}
                      </p>
                      <p className="mt-1 text-xs capitalize text-[var(--ink-faint)]">
                        {widget.type.replaceAll("_", " ")}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[var(--ink-faint)]">
                      {widget.layout.w}×{widget.layout.h}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper-raised)] p-5">
              <p className="eyebrow">Why this plan</p>
              <ul className="mt-4 space-y-4">
                {plan.reasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex gap-3 text-sm leading-6 text-[var(--ink-muted)]"
                  >
                    <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[var(--accent)]">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
            {warning ? (
              <p className="mt-4 rounded-xl border border-[#d9b35f] bg-[#fff4d6] p-4 text-sm leading-6 text-[#684b0c]">
                {warning}
              </p>
            ) : null}
          </aside>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section>
            <label className="field-label" htmlFor="dashboard-prompt">
              What should this dashboard help you understand?
            </label>
            <textarea
              data-autofocus
              id="dashboard-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              className="form-input mt-2 min-h-44 resize-y p-4 text-base leading-7"
              placeholder="Example: Compare my sleep and mood, show gym consistency, and keep the rest simple."
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setPrompt(example)}
                  className="min-h-10 cursor-pointer rounded-full border border-[var(--line-strong)] px-3 text-left text-xs text-[var(--ink-muted)] hover:border-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  {example}
                </button>
              ))}
            </div>
            {error ? (
              <p
                role="alert"
                className="mt-4 text-sm font-medium text-[var(--danger)]"
              >
                {error}
              </p>
            ) : null}
          </section>

          <aside className="rounded-2xl border border-[var(--line)] bg-[var(--paper-raised)] p-5">
            <span className="grid size-10 place-items-center rounded-xl bg-[var(--ink)] text-[var(--accent)]">
              <LockKeyhole className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-semibold text-[var(--ink)]">
              Private by default
            </h3>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
              The built-in planner runs locally and sends nothing away. An
              operator can explicitly enable Vercel AI Gateway later; the UI
              labels which engine produced every plan.
            </p>
            <div className="mt-5 border-t border-[var(--line)] pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                Available context
              </p>
              <p className="mt-2 text-sm text-[var(--ink-muted)]">
                {
                  filterAIEligibleTrackers(state.trackers).length
                }{" "}
                eligible trackers · names, fields, goals, and categories only ·
                no journal text or entries
              </p>
            </div>
          </aside>
        </div>
      )}
    </Modal>
  );
}
