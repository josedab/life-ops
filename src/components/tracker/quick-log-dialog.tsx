"use client";

import {
  Check,
  Circle,
  Clock3,
  Copy,
} from "lucide-react";
import { subDays } from "date-fns";
import { useMemo, useState } from "react";

import {
  buildInitialEntryValues,
  EntryFieldsForm,
} from "@/components/capture/entry-form";
import { useApp } from "@/components/app/app-provider";
import { TrackerIcon } from "@/components/tracker/tracker-icon";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type {
  EntryValue,
  Tracker,
  TrackerEntry,
} from "@/lib/domain";
import { cn, toDateTimeLocalValue } from "@/lib/utils";

function findLatestEntry(
  trackerId: string,
  entries: TrackerEntry[],
  excludingId?: string,
): TrackerEntry | undefined {
  return entries
    .filter(
      (entry) =>
        !entry.deletedAt &&
        entry.status === "logged" &&
        entry.trackerId === trackerId &&
        entry.id !== excludingId,
    )
    .toSorted((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0];
}

export function QuickLogDialog({
  open,
  onClose,
  initialTrackerId,
  initialEntryId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialTrackerId?: string;
  initialEntryId?: string;
  onSaved?: (message: string) => void;
}) {
  const { state, addEntry, updateEntry } = useApp();
  const activeTrackers = useMemo(
    () => state.trackers.filter((tracker) => !tracker.archived),
    [state.trackers],
  );
  const existingEntry = state.entries.find(
    (entry) => entry.id === initialEntryId && !entry.deletedAt,
  );
  const defaultTrackerId =
    existingEntry?.trackerId ??
    (initialTrackerId &&
    activeTrackers.some((item) => item.id === initialTrackerId)
      ? initialTrackerId
      : activeTrackers[0]?.id ?? "");
  const defaultTracker = activeTrackers.find(
    (item) => item.id === defaultTrackerId,
  );
  const [trackerId, setTrackerId] = useState(defaultTrackerId);
  const [values, setValues] = useState<Record<string, EntryValue>>(() =>
    existingEntry
      ? { ...existingEntry.values }
      : buildInitialEntryValues(defaultTracker),
  );
  const [occurredAt, setOccurredAt] = useState(() =>
    existingEntry
      ? toDateTimeLocalValue(new Date(existingEntry.occurredAt))
      : toDateTimeLocalValue(new Date()),
  );
  const [status, setStatus] = useState<TrackerEntry["status"]>(
    existingEntry?.status ?? "logged",
  );
  const [note, setNote] = useState(existingEntry?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const tracker = activeTrackers.find((item) => item.id === trackerId);
  const latestEntry = findLatestEntry(
    trackerId,
    state.entries,
    existingEntry?.id,
  );

  function selectTracker(nextTrackerId: string) {
    const nextTracker = activeTrackers.find(
      (item) => item.id === nextTrackerId,
    );
    setTrackerId(nextTrackerId);
    setValues(buildInitialEntryValues(nextTracker));
    setError(null);
  }

  function updateValue(fieldId: string, value: EntryValue) {
    setValues((current) => ({ ...current, [fieldId]: value }));
  }

  function setDateShortcut(dayOffset: number) {
    setOccurredAt(toDateTimeLocalValue(subDays(new Date(), dayOffset)));
  }

  function repeatLastValues() {
    if (!latestEntry) {
      return;
    }
    setValues({ ...latestEntry.values });
  }

  function submit() {
    if (!tracker) {
      setError("Choose something to log.");
      return;
    }
    const missingField = tracker.fields.find((field) => {
      if (!field.required) {
        return false;
      }
      const value = values[field.id];
      return (
        value === undefined ||
        value === "" ||
        (Array.isArray(value) && value.length === 0)
      );
    });
    if (missingField) {
      setError(`${missingField.label} is required.`);
      return;
    }
    const date = new Date(occurredAt);
    if (Number.isNaN(date.getTime())) {
      setError("Choose a valid date and time.");
      return;
    }
    const draft = {
      trackerId: tracker.id,
      occurredAt: date.toISOString(),
      status,
      values,
      note: note.trim() || undefined,
    };
    if (existingEntry) {
      updateEntry(existingEntry.id, draft);
      onSaved?.(`${tracker.name} entry updated`);
    } else {
      addEntry(draft);
      onSaved?.(
        status === "planned"
          ? `${tracker.name} planned`
          : `${tracker.name} logged`,
      );
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existingEntry ? "Edit signal" : "Log a signal"}
      description={
        existingEntry
          ? "Correct the record without losing its identity or creation history."
          : "Capture the useful minimum. Context is optional; perfection is not required."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Check className="size-4" aria-hidden="true" />
            {existingEntry ? "Save changes" : "Save entry"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <TrackerPicker
          trackers={activeTrackers}
          trackerId={trackerId}
          onSelect={selectTracker}
        />

        <section aria-label="Entry details">
          {tracker ? (
            <div className="space-y-5">
              <EntryFieldsForm
                tracker={tracker}
                values={values}
                onChange={updateValue}
              />

              {!existingEntry && latestEntry ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={repeatLastValues}
                >
                  <Copy className="size-4" aria-hidden="true" />
                  Repeat last values
                </Button>
              ) : null}

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label className="field-label" htmlFor="entry-time">
                    When
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="min-h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--paper-raised)]"
                      onClick={() => setDateShortcut(0)}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      className="min-h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--paper-raised)]"
                      onClick={() => setDateShortcut(1)}
                    >
                      Yesterday
                    </button>
                  </div>
                </div>
                <div className="relative mt-2">
                  <Clock3
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-faint)]"
                    aria-hidden="true"
                  />
                  <input
                    id="entry-time"
                    type="datetime-local"
                    value={occurredAt}
                    onChange={(event) => setOccurredAt(event.target.value)}
                    className="form-input pl-10"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="field-label">Entry state</legend>
                <div className="mt-2 grid grid-cols-2 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-1">
                  {(["logged", "planned"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setStatus(option)}
                      className={cn(
                        "min-h-10 cursor-pointer rounded-lg text-sm font-semibold capitalize",
                        status === option
                          ? "bg-[var(--ink)] text-[var(--paper)]"
                          : "text-[var(--ink-muted)]",
                      )}
                      aria-pressed={status === option}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label className="field-label" htmlFor="entry-note">
                  Context <span className="font-normal">(optional)</span>
                </label>
                <textarea
                  id="entry-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="What made this easier, harder, or worth remembering?"
                  className="form-input mt-2 min-h-24 resize-y py-3"
                />
              </div>

              {error ? (
                <p role="alert" className="text-sm font-medium text-[var(--danger)]">
                  {error}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--line-strong)] p-6 text-sm text-[var(--ink-muted)]">
              Create a tracker before logging your first signal.
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}

function TrackerPicker({
  trackers,
  trackerId,
  onSelect,
}: {
  trackers: Tracker[];
  trackerId: string;
  onSelect: (trackerId: string) => void;
}) {
  return (
    <section aria-label="Choose a tracker">
      <p className="field-label">What are you logging?</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {trackers.map((item) => {
          const selected = item.id === trackerId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors",
                selected
                  ? "border-[var(--ink)] bg-[var(--paper-raised)]"
                  : "border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--paper-raised)]",
              )}
            >
              <span
                className="grid size-9 shrink-0 place-items-center rounded-lg"
                style={{
                  color: item.color,
                  backgroundColor: `color-mix(in srgb, ${item.color} 13%, transparent)`,
                }}
              >
                <TrackerIcon
                  name={item.icon}
                  className="size-[1.15rem]"
                  aria-hidden="true"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                  {item.name}
                </span>
                <span className="block truncate text-xs text-[var(--ink-faint)]">
                  {item.category}
                </span>
              </span>
              {selected ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Circle
                  className="size-4 text-[var(--line-strong)]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
