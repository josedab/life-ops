"use client";

import {
  ArrowRight,
  LoaderCircle,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  planWidgetQuery,
  widgetQueryPlanSchema,
  type WidgetQueryPlan,
} from "@/lib/widget-query";
import { filterAIEligibleTrackers } from "@/lib/ai-privacy";

const EXAMPLES = [
  "Show my study minutes as a weekly bar chart",
  "Compare sleep with mood over 90 days",
  "Add a consistency heatmap for movement",
];

export function AIWidgetDialog({
  open,
  onClose,
  dashboardId,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  dashboardId: string;
  onCreated?: (message: string) => void;
}) {
  const { state, addWidget, appendAIAudit } = useApp();
  const trackers = filterAIEligibleTrackers(state.trackers);
  const [prompt, setPrompt] = useState(EXAMPLES[0]);
  const [plan, setPlan] = useState<WidgetQueryPlan | null>(null);
  const [source, setSource] = useState("local-planner");
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (!trackers.length) {
      setError("Create a tracker first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/widget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, trackers }),
      });
      if (!response.ok) {
        throw new Error("Widget planning failed");
      }
      const payload = (await response.json()) as {
        plan: unknown;
        source: string;
        warning?: string;
      };
      setPlan(widgetQueryPlanSchema.parse(payload.plan));
      setSource(payload.source);
      setWarning(payload.warning ?? null);
    } catch {
      setPlan(planWidgetQuery(prompt, trackers));
      setSource("local-client-fallback");
      setWarning(
        "The generation route was unavailable, so the local parser created this widget.",
      );
    } finally {
      setLoading(false);
    }
  }

  function add() {
    if (!plan) {
      return;
    }
    addWidget(dashboardId, plan.widget);
    appendAIAudit({
      capability: "widget_query",
      privacyTier: source === "ai-gateway" ? "schema_only" : "local",
      source: source === "ai-gateway" ? "ai_gateway" : "local",
      trackerIds: [
        plan.widget.trackerId,
        plan.widget.secondaryTrackerId,
      ].filter((id): id is string => Boolean(id)),
      sentFields:
        source === "ai-gateway" ? ["prompt", "tracker definitions"] : [],
      warning: warning ?? undefined,
    });
    onCreated?.(`${plan.widget.title} added`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? "Review the widget plan" : "Ask for a widget"}
      description="Natural language is translated into a closed, validated widget grammar—not an arbitrary query."
      size="lg"
      footer={
        plan ? (
          <>
            <Button variant="ghost" onClick={() => setPlan(null)}>
              Revise
            </Button>
            <Button onClick={add}>
              Add widget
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
              Plan widget
            </Button>
          </>
        )
      }
    >
      {plan ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper-raised)] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">{plan.widget.type.replace("_", " ")}</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 text-xs text-[var(--ink-muted)]">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                {source === "ai-gateway" ? "Schema-only AI" : "Private local"}
              </span>
            </div>
            <h3 className="mt-4 font-display text-3xl text-[var(--ink)]">
              {plan.widget.title}
            </h3>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
              {plan.explanation}
            </p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-3">
            <PlanValue label="Aggregation" value={plan.widget.aggregation ?? "default"} />
            <PlanValue label="Range" value={plan.widget.range ?? "dashboard"} />
            <PlanValue
              label="Size"
              value={`${plan.widget.layout.w} × ${plan.widget.layout.h}`}
            />
          </dl>
          {warning ? (
            <p className="rounded-xl border border-[#d9b35f] bg-[#fff4d6] p-3 text-sm text-[#684b0c]">
              {warning}
            </p>
          ) : null}
        </div>
      ) : (
        <div>
          <label className="field-label" htmlFor="widget-query">
            What should the widget show?
          </label>
          <textarea
            data-autofocus
            id="widget-query"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            className="form-input mt-2 min-h-36 resize-y p-4 text-base leading-7"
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

function PlanValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] p-4">
      <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
        {label}
      </dt>
      <dd className="mt-2 text-sm font-semibold capitalize text-[var(--ink)]">
        {value.replace("_", " ")}
      </dd>
    </div>
  );
}
