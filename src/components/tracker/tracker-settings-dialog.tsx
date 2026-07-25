"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { Tracker, TrackerGoal } from "@/lib/domain";
import { TRACKER_COLORS } from "@/lib/tracker-templates";
import { cn } from "@/lib/utils";

export function TrackerSettingsDialog({
  open,
  onClose,
  tracker,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  tracker: Tracker;
  onSaved?: (message: string) => void;
}) {
  const { updateTracker } = useApp();
  const [name, setName] = useState(tracker.name);
  const [description, setDescription] = useState(tracker.description);
  const [category, setCategory] = useState(tracker.category);
  const [color, setColor] = useState(tracker.color);
  const [goalTarget, setGoalTarget] = useState(
    tracker.goal?.target ? String(tracker.goal.target) : "",
  );
  const [goalEnabled, setGoalEnabled] = useState(Boolean(tracker.goal));
  const [goalType, setGoalType] = useState<TrackerGoal["type"]>(
    tracker.goal?.type ?? "target",
  );
  const [goalDirection, setGoalDirection] = useState<
    TrackerGoal["direction"]
  >(tracker.goal?.direction ?? "at_least");
  const [goalPeriod, setGoalPeriod] = useState<TrackerGoal["period"]>(
    tracker.goal?.period ?? "day",
  );
  const [goalMax, setGoalMax] = useState(
    tracker.goal?.max ? String(tracker.goal.max) : "",
  );
  const [intentionCue, setIntentionCue] = useState(
    tracker.implementationIntention?.cue ?? "",
  );
  const [intentionAction, setIntentionAction] = useState(
    tracker.implementationIntention?.action ?? "",
  );
  const [excludeFromAI, setExcludeFromAI] = useState(
    tracker.excludeFromAI ?? false,
  );
  const [archived, setArchived] = useState(tracker.archived);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!name.trim() || !category.trim()) {
      setError("Name and category are required.");
      return;
    }
    const parsedGoal = goalEnabled && goalTarget ? Number(goalTarget) : null;
    const parsedMax =
      goalEnabled && goalDirection === "between" && goalMax
        ? Number(goalMax)
        : undefined;
    if (goalEnabled && (parsedGoal === null || !Number.isFinite(parsedGoal) || parsedGoal <= 0)) {
      setError("Goal target must be a positive number.");
      return;
    }
    if (
      goalEnabled &&
      goalDirection === "between" &&
      (!parsedMax || parsedMax < parsedGoal!)
    ) {
      setError("A between goal needs a maximum above the minimum.");
      return;
    }
    const goal: TrackerGoal | undefined =
      goalEnabled && parsedGoal !== null
        ? {
            type: goalType,
            target: parsedGoal,
            period: goalPeriod,
            direction: goalType === "frequency" ? "at_least" : goalDirection,
            max: goalDirection === "between" ? parsedMax : undefined,
          }
        : undefined;
    updateTracker(tracker.id, {
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      color,
      goal,
      implementationIntention:
        intentionCue.trim() && intentionAction.trim()
          ? {
              cue: intentionCue.trim(),
              action: intentionAction.trim(),
            }
          : undefined,
      excludeFromAI,
      archived,
    });
    onSaved?.(`${name.trim()} updated`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Configure tracker"
      description="Adjust the meaning and target without changing historical entries."
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Check className="size-4" aria-hidden="true" />
            Save tracker
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="field-label" htmlFor="settings-name">
            Name
          </label>
          <input
            data-autofocus
            id="settings-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="form-input mt-2"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="settings-description">
            Purpose
          </label>
          <textarea
            id="settings-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="form-input mt-2 min-h-24 resize-y py-3"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="settings-category">
              Category
            </label>
            <input
              id="settings-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="form-input mt-2"
            />
          </div>
        </div>

        <fieldset className="rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={goalEnabled}
              onChange={(event) => setGoalEnabled(event.target.checked)}
              className="size-4 accent-[var(--ink)]"
            />
            <span className="text-sm font-semibold text-[var(--ink)]">
              Use a goal
            </span>
          </label>
          {goalEnabled ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="settings-goal-type">
                  Goal type
                </label>
                <select
                  id="settings-goal-type"
                  value={goalType}
                  onChange={(event) =>
                    setGoalType(event.target.value as TrackerGoal["type"])
                  }
                  className="form-input mt-2"
                >
                  <option value="target">Metric target</option>
                  <option value="frequency">Frequency</option>
                  <option value="range">Range</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="settings-goal">
                  {goalDirection === "between" ? "Minimum" : "Target"}
                </label>
                <input
                  id="settings-goal"
                  type="number"
                  min="0"
                  step="any"
                  value={goalTarget}
                  onChange={(event) => setGoalTarget(event.target.value)}
                  className="form-input mt-2"
                />
              </div>
              {goalType !== "frequency" ? (
                <div>
                  <label
                    className="field-label"
                    htmlFor="settings-goal-direction"
                  >
                    Better when
                  </label>
                  <select
                    id="settings-goal-direction"
                    value={goalDirection}
                    onChange={(event) =>
                      setGoalDirection(
                        event.target.value as TrackerGoal["direction"],
                      )
                    }
                    className="form-input mt-2"
                  >
                    <option value="at_least">At least</option>
                    <option value="at_most">At most</option>
                    <option value="between">Between</option>
                  </select>
                </div>
              ) : null}
              <div>
                <label className="field-label" htmlFor="settings-goal-period">
                  Period
                </label>
                <select
                  id="settings-goal-period"
                  value={goalPeriod}
                  onChange={(event) =>
                    setGoalPeriod(event.target.value as TrackerGoal["period"])
                  }
                  className="form-input mt-2"
                >
                  <option value="day">Day</option>
                  <option value="week">Week</option>
                  <option value="month">Month</option>
                </select>
              </div>
              {goalDirection === "between" && goalType !== "frequency" ? (
                <div>
                  <label className="field-label" htmlFor="settings-goal-max">
                    Maximum
                  </label>
                  <input
                    id="settings-goal-max"
                    type="number"
                    min="0"
                    step="any"
                    value={goalMax}
                    onChange={(event) => setGoalMax(event.target.value)}
                    className="form-input mt-2"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </fieldset>

        <fieldset className="rounded-xl border border-[var(--line)] p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
            Implementation intention
          </legend>
          <div className="mt-2 space-y-3">
            <div>
              <label className="field-label" htmlFor="settings-cue">
                When…
              </label>
              <input
                id="settings-cue"
                value={intentionCue}
                onChange={(event) => setIntentionCue(event.target.value)}
                className="form-input mt-2"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="settings-action">
                I will…
              </label>
              <input
                id="settings-action"
                value={intentionAction}
                onChange={(event) => setIntentionAction(event.target.value)}
                className="form-input mt-2"
              />
            </div>
          </div>
        </fieldset>

        <div className="grid gap-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--ink-muted)]">
            <input
              type="checkbox"
              checked={excludeFromAI}
              onChange={(event) => setExcludeFromAI(event.target.checked)}
              className="size-4 accent-[var(--ink)]"
            />
            Exclude this tracker from external AI context
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--ink-muted)]">
            <input
              type="checkbox"
              checked={archived}
              onChange={(event) => setArchived(event.target.checked)}
              className="size-4 accent-[var(--ink)]"
            />
            Archive this tracker
          </label>
        </div>

        <div>
          <p className="field-label">Color</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TRACKER_COLORS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setColor(item)}
                className={cn(
                  "grid size-11 cursor-pointer place-items-center rounded-full border-2",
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
                    <Check className="size-4 text-white" aria-hidden="true" />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-sm font-medium text-[var(--danger)]">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
