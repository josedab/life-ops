"use client";

import {
  ArrowRight,
  Check,
  LoaderCircle,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  generateTrackerLocally,
  generatedTrackerPlanSchema,
  type GeneratedTrackerPlan,
} from "@/lib/tracker-designer";
import { buildStarterWidgets } from "@/lib/tracker-templates";

const EXAMPLES = [
  "Track migraines with severity and useful context",
  "Track sleep hours and how rested I feel",
  "Track focused study sessions",
];

export function AITrackerDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
}) {
  const { addTracker, createDashboard, appendAIAudit } = useApp();
  const [prompt, setPrompt] = useState(EXAMPLES[0]);
  const [plan, setPlan] = useState<GeneratedTrackerPlan | null>(null);
  const [source, setSource] = useState("local-planner");
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (prompt.trim().length < 3) {
      setError("Describe what you want to track.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!response.ok) {
        throw new Error("Tracker design failed");
      }
      const payload = (await response.json()) as {
        plan: unknown;
        source: string;
        warning?: string;
      };
      setPlan(generatedTrackerPlanSchema.parse(payload.plan));
      setSource(payload.source);
      setWarning(payload.warning ?? null);
    } catch {
      setPlan(generateTrackerLocally(prompt));
      setSource("local-client-fallback");
      setWarning(
        "The generation route was unavailable, so this proposal was created in your browser.",
      );
    } finally {
      setLoading(false);
    }
  }

  function create() {
    if (!plan) {
      return;
    }
    const tracker = addTracker(plan.draft);
    createDashboard({
      title: `${tracker.name} dashboard`,
      description: `A starter lens for ${tracker.name.toLowerCase()}.`,
      category: tracker.category,
      accent: tracker.color,
      defaultRange: "30d",
      widgets: buildStarterWidgets(tracker.id, plan.template).map(
        (widget, index) => ({
          schemaVersion: 2,
          id: `widget-${tracker.id}-${index}`,
          ...widget,
        }),
      ),
    });
    appendAIAudit({
      capability: "tracker_plan",
      privacyTier: "local",
      source: source === "ai-gateway" ? "ai_gateway" : "local",
      trackerIds: [tracker.id],
      sentFields: source === "ai-gateway" ? ["prompt"] : [],
      warning: warning ?? undefined,
    });
    onCreated?.(`${tracker.name} and its dashboard are ready`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? "Review the tracker proposal" : "Design a tracker"}
      description={
        plan
          ? "Review the actual fields and goal before anything is saved."
          : "Describe the signal in ordinary language. The local planner works without a key."
      }
      size="lg"
      footer={
        plan ? (
          <>
            <Button variant="ghost" onClick={() => setPlan(null)}>
              Revise
            </Button>
            <Button onClick={create}>
              Create tracker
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
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-4" aria-hidden="true" />
              )}
              Generate proposal
            </Button>
          </>
        )
      }
    >
      {plan ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper-raised)] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">{plan.template}</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 text-xs text-[var(--ink-muted)]">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                {source === "ai-gateway" ? "Schema-only AI" : "Private local"}
              </span>
            </div>
            <h3 className="mt-4 font-display text-3xl text-[var(--ink)]">
              {plan.draft.name}
            </h3>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
              {plan.draft.description}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {plan.draft.fields.map((field) => (
              <article
                key={field.id}
                className="rounded-xl border border-[var(--line)] p-4"
              >
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {field.label}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-faint)]">
                  {field.type}
                  {field.unit ? ` · ${field.unit}` : ""}
                </p>
              </article>
            ))}
          </div>
          {plan.draft.goal ? (
            <p className="rounded-xl border border-[var(--line)] p-4 text-sm text-[var(--ink-muted)]">
              Goal: {plan.draft.goal.direction.replace("_", " ")}{" "}
              {plan.draft.goal.target} per {plan.draft.goal.period}
              {plan.draft.goal.max ? ` to ${plan.draft.goal.max}` : ""}
            </p>
          ) : null}
          <ul className="space-y-2">
            {plan.reasons.map((reason) => (
              <li
                key={reason}
                className="flex gap-2 text-sm leading-6 text-[var(--ink-muted)]"
              >
                <Check
                  className="mt-1 size-4 shrink-0 text-[var(--success)]"
                  aria-hidden="true"
                />
                {reason}
              </li>
            ))}
          </ul>
          {warning ? (
            <p className="rounded-xl border border-[#d9b35f] bg-[#fff4d6] p-3 text-sm text-[#684b0c]">
              {warning}
            </p>
          ) : null}
        </div>
      ) : (
        <div>
          <label className="field-label" htmlFor="tracker-design-prompt">
            What should LifeOps help you notice?
          </label>
          <textarea
            data-autofocus
            id="tracker-design-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            className="form-input mt-2 min-h-40 resize-y p-4 text-base leading-7"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setPrompt(example)}
                className="min-h-10 cursor-pointer rounded-full border border-[var(--line-strong)] px-3 text-xs text-[var(--ink-muted)]"
              >
                {example}
              </button>
            ))}
          </div>
          <p className="mt-5 text-xs leading-5 text-[var(--ink-faint)]">
            External AI, when enabled, receives only this prompt. It does not
            receive your entries, notes, or existing tracker history.
          </p>
          {error ? (
            <p role="alert" className="mt-4 text-sm font-medium text-[var(--danger)]">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
