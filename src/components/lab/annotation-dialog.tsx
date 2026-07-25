"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { currentLocalDate } from "@/domain";

const COLORS = ["#e27048", "#315cdd", "#2c8b72", "#e0a928", "#7056c8"];

export function AnnotationDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
  const { state, addAnnotation } = useApp();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<
    "health" | "travel" | "work" | "relationship" | "environment" | "routine" | "other"
  >("health");
  const [startDate, setStartDate] = useState(() =>
    currentLocalDate(new Date(), state.preferences.timezone),
  );
  const [endDate, setEndDate] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [note, setNote] = useState("");
  const [trackerIds, setTrackerIds] = useState<string[]>([]);
  const [excludeFromBaselines, setExcludeFromBaselines] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!title.trim()) {
      setError("Give this life event a title.");
      return;
    }
    if (endDate && endDate < startDate) {
      setError("End date cannot be before start date.");
      return;
    }
    addAnnotation({
      title: title.trim(),
      category,
      startDate,
      endDate: endDate || undefined,
      color,
      note: note.trim() || undefined,
      trackerIds: trackerIds.length ? trackerIds : undefined,
      excludeFromBaselines,
    });
    onSaved?.("Life context added");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add life context"
      description="Explain a period before interpreting it as success or failure."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Check className="size-4" aria-hidden="true" />
            Add context
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="field-label" htmlFor="annotation-title">
            Title
          </label>
          <input
            data-autofocus
            id="annotation-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Flu, travel, deadline week…"
            className="form-input mt-2"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="annotation-category">
              Category
            </label>
            <select
              id="annotation-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as typeof category)
              }
              className="form-input mt-2"
            >
              {[
                "health",
                "travel",
                "work",
                "relationship",
                "environment",
                "routine",
                "other",
              ].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="annotation-start">
              Start
            </label>
            <input
              id="annotation-start"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="form-input mt-2"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="annotation-end">
              End <span className="font-normal">(optional)</span>
            </label>
            <input
              id="annotation-end"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="form-input mt-2"
            />
          </div>
        </div>
        <div>
          <p className="field-label">Applies to</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {state.trackers
              .filter((tracker) => !tracker.archived)
              .map((tracker) => {
                const selected = trackerIds.includes(tracker.id);
                return (
                  <button
                    key={tracker.id}
                    type="button"
                    onClick={() =>
                      setTrackerIds((current) =>
                        selected
                          ? current.filter((id) => id !== tracker.id)
                          : [...current, tracker.id],
                      )
                    }
                    className={`min-h-10 cursor-pointer rounded-full border px-3 text-xs font-semibold ${
                      selected
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--line-strong)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {tracker.name}
                  </button>
                );
              })}
          </div>
          <p className="mt-2 text-xs text-[var(--ink-faint)]">
            No selection means the context applies to the whole workspace.
          </p>
        </div>
        <div>
          <label className="field-label" htmlFor="annotation-note">
            Note <span className="font-normal">(optional)</span>
          </label>
          <textarea
            id="annotation-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="form-input mt-2 min-h-24 resize-y py-3"
          />
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] p-4">
          <input
            type="checkbox"
            checked={excludeFromBaselines}
            onChange={(event) => setExcludeFromBaselines(event.target.checked)}
            className="mt-1 size-4 accent-[var(--ink)]"
          />
          <span>
            <span className="block text-sm font-semibold text-[var(--ink)]">
              Exclude this period from personal baselines
            </span>
            <span className="mt-1 block text-xs leading-5 text-[var(--ink-muted)]">
              Useful for illness, travel, or exceptional circumstances.
            </span>
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              onClick={() => setColor(candidate)}
              className="size-9 cursor-pointer rounded-full border-2"
              style={{
                backgroundColor: candidate,
                borderColor: color === candidate ? "var(--ink)" : "transparent",
              }}
              aria-label={`Use ${candidate}`}
            />
          ))}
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
