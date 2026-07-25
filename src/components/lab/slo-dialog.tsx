"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { GoalDirection } from "@/domain";

export function SloDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
  const { state, addSlo } = useApp();
  const trackers = state.trackers.filter(
    (tracker) => !tracker.archived && tracker.kind !== "journal",
  );
  const first = trackers[0];
  const [title, setTitle] = useState("");
  const [trackerId, setTrackerId] = useState(first?.id ?? "");
  const tracker = trackers.find((candidate) => candidate.id === trackerId);
  const [fieldId, setFieldId] = useState(first?.primaryFieldId ?? "");
  const [direction, setDirection] = useState<GoalDirection>("at_least");
  const [target, setTarget] = useState("1");
  const [max, setMax] = useState("");
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [requiredSuccessRate, setRequiredSuccessRate] = useState(80);
  const [windowPeriods, setWindowPeriods] = useState(8);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const parsedTarget = Number(target);
    const parsedMax = max ? Number(max) : undefined;
    if (!title.trim() || !tracker || !Number.isFinite(parsedTarget)) {
      setError("Title, tracker, and a numeric target are required.");
      return;
    }
    if (direction === "between" && (!parsedMax || parsedMax < parsedTarget)) {
      setError("A between SLO needs a valid maximum.");
      return;
    }
    addSlo({
      title: title.trim(),
      trackerId: tracker.id,
      fieldId,
      direction,
      target: parsedTarget,
      max: direction === "between" ? parsedMax : undefined,
      period,
      requiredSuccessRate,
      windowPeriods,
    });
    onSaved?.("Personal SLO created");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a personal SLO"
      description="Define reliability over several periods and make room for an explicit error budget."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Check className="size-4" aria-hidden="true" />
            Create SLO
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="field-label" htmlFor="slo-title">
            Title
          </label>
          <input
            data-autofocus
            id="slo-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Reliable focused work"
            className="form-input mt-2"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="slo-tracker">
              Tracker
            </label>
            <select
              id="slo-tracker"
              value={trackerId}
              onChange={(event) => {
                setTrackerId(event.target.value);
                setFieldId(
                  trackers.find(
                    (candidate) => candidate.id === event.target.value,
                  )?.primaryFieldId ?? "",
                );
              }}
              className="form-input mt-2"
            >
              {trackers.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="slo-field">
              Field
            </label>
            <select
              id="slo-field"
              value={fieldId}
              onChange={(event) => setFieldId(event.target.value)}
              className="form-input mt-2"
            >
              {tracker?.fields.map((field) => (
                <option key={field.id} value={field.id}>
                  {field.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="slo-direction">
              Better when
            </label>
            <select
              id="slo-direction"
              value={direction}
              onChange={(event) =>
                setDirection(event.target.value as GoalDirection)
              }
              className="form-input mt-2"
            >
              <option value="at_least">At least</option>
              <option value="at_most">At most</option>
              <option value="between">Between</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="slo-target">
              Target
            </label>
            <input
              id="slo-target"
              type="number"
              step="any"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              className="form-input mt-2"
            />
          </div>
          {direction === "between" ? (
            <div>
              <label className="field-label" htmlFor="slo-max">
                Maximum
              </label>
              <input
                id="slo-max"
                type="number"
                step="any"
                value={max}
                onChange={(event) => setMax(event.target.value)}
                className="form-input mt-2"
              />
            </div>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="slo-period">
              Period
            </label>
            <select
              id="slo-period"
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as typeof period)
              }
              className="form-input mt-2"
            >
              <option value="week">Week</option>
              <option value="month">Month</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="slo-rate">
              Required success %
            </label>
            <input
              id="slo-rate"
              type="number"
              min={50}
              max={100}
              value={requiredSuccessRate}
              onChange={(event) =>
                setRequiredSuccessRate(Number(event.target.value))
              }
              className="form-input mt-2"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="slo-window">
              Window periods
            </label>
            <input
              id="slo-window"
              type="number"
              min={2}
              max={52}
              value={windowPeriods}
              onChange={(event) => setWindowPeriods(Number(event.target.value))}
              className="form-input mt-2"
            />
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
