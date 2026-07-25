"use client";

import { Check } from "lucide-react";
import { addDays } from "date-fns";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { currentLocalDate } from "@/domain";

export function ExperimentDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
  const { state, addExperiment } = useApp();
  const trackers = state.trackers.filter(
    (tracker) => !tracker.archived && tracker.kind !== "journal",
  );
  const first = trackers[0];
  const [title, setTitle] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [trackerId, setTrackerId] = useState(first?.id ?? "");
  const tracker = trackers.find((candidate) => candidate.id === trackerId);
  const [fieldId, setFieldId] = useState(first?.primaryFieldId ?? "");
  const [startDate, setStartDate] = useState(() =>
    currentLocalDate(new Date(), state.preferences.timezone),
  );
  const [endDate, setEndDate] = useState(() =>
    currentLocalDate(addDays(new Date(), 13), state.preferences.timezone),
  );
  const [baselineDays, setBaselineDays] = useState(14);
  const [expectedDirection, setExpectedDirection] = useState<
    "increase" | "decrease" | "maintain"
  >("increase");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!title.trim() || !hypothesis.trim() || !tracker) {
      setError("Title, hypothesis, and tracker are required.");
      return;
    }
    addExperiment({
      title: title.trim(),
      hypothesis: hypothesis.trim(),
      trackerId: tracker.id,
      fieldId,
      startDate,
      endDate,
      baselineDays,
      expectedDirection,
    });
    onSaved?.("Experiment pre-registered");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pre-register an experiment"
      description="State the hypothesis before the trial ends so the result can honestly be inconclusive."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Check className="size-4" aria-hidden="true" />
            Register experiment
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="field-label" htmlFor="experiment-title">
            Title
          </label>
          <input
            data-autofocus
            id="experiment-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Earlier lights out"
            className="form-input mt-2"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="experiment-hypothesis">
            Hypothesis
          </label>
          <textarea
            id="experiment-hypothesis"
            value={hypothesis}
            onChange={(event) => setHypothesis(event.target.value)}
            placeholder="Going to bed before 23:30 will improve next-day focus."
            className="form-input mt-2 min-h-24 resize-y py-3"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="experiment-tracker">
              Outcome tracker
            </label>
            <select
              id="experiment-tracker"
              value={trackerId}
              onChange={(event) => {
                setTrackerId(event.target.value);
                const selected = trackers.find(
                  (candidate) => candidate.id === event.target.value,
                );
                setFieldId(selected?.primaryFieldId ?? "");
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
            <label className="field-label" htmlFor="experiment-field">
              Outcome field
            </label>
            <select
              id="experiment-field"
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="experiment-start">
              Trial starts
            </label>
            <input
              id="experiment-start"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="form-input mt-2"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="experiment-end">
              Trial ends
            </label>
            <input
              id="experiment-end"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="form-input mt-2"
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="experiment-baseline">
              Baseline days
            </label>
            <input
              id="experiment-baseline"
              type="number"
              min={7}
              max={90}
              value={baselineDays}
              onChange={(event) => setBaselineDays(Number(event.target.value))}
              className="form-input mt-2"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="experiment-direction">
              Expected direction
            </label>
            <select
              id="experiment-direction"
              value={expectedDirection}
              onChange={(event) =>
                setExpectedDirection(
                  event.target.value as typeof expectedDirection,
                )
              }
              className="form-input mt-2"
            >
              <option value="increase">Increase</option>
              <option value="decrease">Decrease</option>
              <option value="maintain">Remain stable</option>
            </select>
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
