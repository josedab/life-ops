"use client";

import { ArrowRight, Check, Plus, Sparkles } from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { AITrackerDialog } from "@/components/tracker/ai-tracker-dialog";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { TrackerTemplate } from "@/lib/domain";
import {
  buildStarterWidgets,
  buildTrackerDraft,
  TRACKER_COLORS,
  TRACKER_TEMPLATE_META,
} from "@/lib/tracker-templates";
import { cn } from "@/lib/utils";

const templates = Object.keys(
  TRACKER_TEMPLATE_META,
) as TrackerTemplate[];

export function CreateTrackerDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
}) {
  const { addTracker, createDashboard } = useApp();
  const [step, setStep] = useState<"template" | "details">("template");
  const [template, setTemplate] = useState<TrackerTemplate>("habit");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Personal");
  const [color, setColor] = useState(TRACKER_COLORS[0]);
  const [unit, setUnit] = useState("");
  const [checklistItems, setChecklistItems] = useState(
    "First item, Second item, Third item",
  );
  const [ratingMax, setRatingMax] = useState(10);
  const [intentionCue, setIntentionCue] = useState("");
  const [intentionAction, setIntentionAction] = useState("");
  const [createStarterDashboard, setCreateStarterDashboard] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);

  function continueWithTemplate(nextTemplate: TrackerTemplate) {
    setTemplate(nextTemplate);
    setName(
      nextTemplate === "habit"
        ? "Morning walk"
        : nextTemplate === "quantity"
          ? "Water"
          : nextTemplate === "duration"
            ? "Practice"
            : nextTemplate === "rating"
              ? "Energy"
              : nextTemplate === "checklist"
                ? "Evening reset"
                : "Daily reflection",
    );
    setStep("details");
  }

  function submit() {
    if (!name.trim()) {
      setError("Give this tracker a name.");
      return;
    }
    if (!category.trim()) {
      setError("Choose a category.");
      return;
    }

    const draft = {
      ...buildTrackerDraft({
        template,
        name: name.trim(),
        description: description.trim(),
        category: category.trim(),
        color,
        unit,
        checklistItems: checklistItems
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        ratingMax,
      }),
      implementationIntention:
        intentionCue.trim() && intentionAction.trim()
          ? {
              cue: intentionCue.trim(),
              action: intentionAction.trim(),
            }
          : undefined,
    };
    const tracker = addTracker(draft);

    if (createStarterDashboard) {
      createDashboard({
        title: `${tracker.name} dashboard`,
        description: `A starter view for ${tracker.name.toLowerCase()}, ready to edit.`,
        category: tracker.category,
        accent: tracker.color,
        defaultRange: "30d",
        widgets: buildStarterWidgets(tracker.id, template).map(
          (widget, index) => ({
            schemaVersion: 2 as const,
            id: `widget-${tracker.id}-${index}`,
            ...widget,
          }),
        ),
      });
    }

    onCreated?.(
      createStarterDashboard
        ? `${tracker.name} and its starter dashboard are ready`
        : `${tracker.name} is ready`,
    );
    onClose();
  }

  return (
    <>
      <Modal
      open={open}
      onClose={onClose}
      title={step === "template" ? "Create a tracker" : `Set up ${TRACKER_TEMPLATE_META[template].title.toLowerCase()}`}
      description={
        step === "template"
          ? "Choose the shape of the signal. You can change the labels and goals later."
          : TRACKER_TEMPLATE_META[template].description
      }
      size={step === "template" ? "xl" : "lg"}
      footer={
        step === "details" ? (
          <>
            <Button variant="ghost" onClick={() => setStep("template")}>
              Back
            </Button>
            <Button onClick={submit}>
              <Plus className="size-4" aria-hidden="true" />
              Create tracker
            </Button>
          </>
        ) : undefined
      }
    >
      {step === "template" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="group flex min-h-44 cursor-pointer flex-col rounded-2xl border border-[var(--ink)] bg-[var(--ink)] p-5 text-left text-[var(--paper)] transition-transform hover:-translate-y-0.5"
          >
            <Sparkles className="size-5 text-[var(--accent)]" aria-hidden="true" />
            <span className="mt-6 text-base font-semibold">
              Describe with AI
            </span>
            <span className="mt-1 text-sm leading-6 text-white/70">
              Generate a typed proposal, then review it before saving.
            </span>
            <span className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-white/55">
              Works locally without a key
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </button>
          {templates.map((item, index) => {
            const meta = TRACKER_TEMPLATE_META[item];
            return (
              <button
                key={item}
                type="button"
                onClick={() => continueWithTemplate(item)}
                className="group flex min-h-44 cursor-pointer flex-col rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 text-left transition-[border-color,background-color,transform] hover:-translate-y-0.5 hover:border-[var(--ink-muted)] hover:bg-[var(--paper-raised)]"
              >
                <span
                  className="mb-6 size-3 rounded-full"
                  style={{ backgroundColor: TRACKER_COLORS[index] }}
                />
                <span className="text-base font-semibold text-[var(--ink)]">
                  {meta.title}
                </span>
                <span className="mt-1 text-sm leading-6 text-[var(--ink-muted)]">
                  {meta.description}
                </span>
                <span className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-[var(--ink-faint)]">
                  {meta.example}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_0.82fr]">
          <div className="space-y-5">
            <div>
              <label className="field-label" htmlFor="tracker-name">
                Name
              </label>
              <input
                data-autofocus
                id="tracker-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="form-input mt-2"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="tracker-description">
                What does this help you notice?
              </label>
              <textarea
                id="tracker-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Keep this purpose-focused, not performance-focused."
                className="form-input mt-2 min-h-24 resize-y py-3"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="tracker-category">
                  Category
                </label>
                <input
                  id="tracker-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="form-input mt-2"
                />
              </div>
              {template === "quantity" ? (
                <div>
                  <label className="field-label" htmlFor="tracker-unit">
                    Unit
                  </label>
                  <input
                    id="tracker-unit"
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                    placeholder="pages, glasses, km"
                    className="form-input mt-2"
                  />
                </div>
              ) : null}
              {template === "rating" ? (
                <div>
                  <label className="field-label" htmlFor="tracker-rating-max">
                    Scale maximum
                  </label>
                  <select
                    id="tracker-rating-max"
                    value={ratingMax}
                    onChange={(event) => setRatingMax(Number(event.target.value))}
                    className="form-input mt-2"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                  </select>
                </div>
              ) : null}
            </div>

            {template === "checklist" ? (
              <div>
                <label className="field-label" htmlFor="tracker-items">
                  Checklist items
                </label>
                <input
                  id="tracker-items"
                  value={checklistItems}
                  onChange={(event) => setChecklistItems(event.target.value)}
                  className="form-input mt-2"
                  aria-describedby="tracker-items-help"
                />
                <p
                  id="tracker-items-help"
                  className="mt-2 text-xs leading-5 text-[var(--ink-faint)]"
                >
                  Separate items with commas. Keep the routine small enough to
                  finish on an ordinary day.
                </p>
              </div>
            ) : null}

            <fieldset className="rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                Optional implementation intention
              </legend>
              <p className="mt-1 text-xs leading-5 text-[var(--ink-muted)]">
                Concrete if-then plans are more useful than vague motivation.
              </p>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="field-label" htmlFor="tracker-cue">
                    When this happens…
                  </label>
                  <input
                    id="tracker-cue"
                    value={intentionCue}
                    onChange={(event) => setIntentionCue(event.target.value)}
                    placeholder="After I finish lunch"
                    className="form-input mt-2"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="tracker-action">
                    I will…
                  </label>
                  <input
                    id="tracker-action"
                    value={intentionAction}
                    onChange={(event) => setIntentionAction(event.target.value)}
                    placeholder="Walk outside for ten minutes"
                    className="form-input mt-2"
                  />
                </div>
              </div>
            </fieldset>
          </div>

          <aside className="space-y-5">
            <div>
              <p className="field-label">Color</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TRACKER_COLORS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setColor(item)}
                    className={cn(
                      "grid size-11 cursor-pointer place-items-center rounded-full border-2 transition-transform hover:scale-105",
                      color === item
                        ? "border-[var(--ink)]"
                        : "border-transparent",
                    )}
                    aria-label={`Use color ${item}`}
                    aria-pressed={color === item}
                  >
                    <span
                      className="grid size-8 place-items-center rounded-full"
                      style={{ backgroundColor: item }}
                    >
                      {color === item ? (
                        <Check
                          className="size-4 text-white"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
              <input
                type="checkbox"
                checked={createStarterDashboard}
                onChange={(event) =>
                  setCreateStarterDashboard(event.target.checked)
                }
                className="mt-1 size-4 accent-[var(--ink)]"
              />
              <span>
                <span className="block text-sm font-semibold text-[var(--ink)]">
                  Create a starter dashboard
                </span>
                <span className="mt-1 block text-xs leading-5 text-[var(--ink-muted)]">
                  Adds sensible widgets for this tracker. GridStack handles the
                  layout, and every widget remains editable.
                </span>
              </span>
            </label>

            <div
              className="rounded-2xl border border-[var(--line)] p-5"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${color} 14%, var(--paper)), var(--paper))`,
              }}
            >
              <p className="eyebrow">Preview</p>
              <h3 className="mt-3 font-display text-2xl text-[var(--ink)]">
                {name || "Your tracker"}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
                {description ||
                  "A useful signal, captured with as little friction as possible."}
              </p>
            </div>
          </aside>

          {error ? (
            <p
              role="alert"
              className="text-sm font-medium text-[var(--danger)] lg:col-span-2"
            >
              {error}
            </p>
          ) : null}
        </div>
      )}
      </Modal>
      {aiOpen ? (
        <AITrackerDialog
          open
          onClose={() => setAiOpen(false)}
          onCreated={(message) => {
            onCreated?.(message);
            onClose();
          }}
        />
      ) : null}
    </>
  );
}
