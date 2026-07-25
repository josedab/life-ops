"use client";

import { Check } from "lucide-react";

import type { EntryValue, Tracker, TrackerField } from "@/lib/domain";
import { cn } from "@/lib/utils";

export function getInitialFieldValue(field: TrackerField): EntryValue {
  switch (field.type) {
    case "boolean":
      return true;
    case "duration":
      return 30;
    case "number":
      return field.min ?? 0;
    case "rating":
      return Math.round(((field.min ?? 1) + (field.max ?? 10)) / 2);
    case "multi_select":
      return [];
    case "select":
      return field.options?.[0] ?? "";
    case "text":
      return "";
  }
}

export function buildInitialEntryValues(
  tracker?: Tracker,
): Record<string, EntryValue> {
  if (!tracker) {
    return {};
  }
  return Object.fromEntries(
    tracker.fields.map((field) => [field.id, getInitialFieldValue(field)]),
  );
}

export function EntryFieldsForm({
  tracker,
  values,
  onChange,
}: {
  tracker: Tracker;
  values: Record<string, EntryValue>;
  onChange: (fieldId: string, value: EntryValue) => void;
}) {
  return tracker.fields.map((field) => (
    <EntryFieldInput
      key={field.id}
      field={field}
      value={values[field.id]}
      color={tracker.color}
      onChange={(value) => onChange(field.id, value)}
    />
  ));
}

function EntryFieldInput({
  field,
  value,
  color,
  onChange,
}: {
  field: TrackerField;
  value: EntryValue | undefined;
  color: string;
  onChange: (value: EntryValue) => void;
}) {
  const inputId = `field-${field.id}`;

  if (field.type === "boolean") {
    const checked = value === true;
    return (
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={cn(
          "flex min-h-14 w-full cursor-pointer items-center justify-between rounded-xl border px-4 text-left transition-colors",
          checked
            ? "border-[var(--ink)] bg-[var(--paper-raised)]"
            : "border-[var(--line)] hover:border-[var(--line-strong)]",
        )}
        aria-pressed={checked}
      >
        <span>
          <span className="block text-sm font-semibold text-[var(--ink)]">
            {field.label}
          </span>
          <span className="block text-xs text-[var(--ink-faint)]">
            {checked ? "Marked complete" : "Not completed"}
          </span>
        </span>
        <span
          className="grid size-8 place-items-center rounded-full border"
          style={{
            borderColor: checked ? color : "var(--line-strong)",
            backgroundColor: checked ? color : "transparent",
            color: checked ? "white" : "transparent",
          }}
        >
          <Check className="size-4" aria-hidden="true" />
        </span>
      </button>
    );
  }

  if (field.type === "multi_select") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <fieldset>
        <legend className="field-label">{field.label}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {field.options?.map((option) => {
            const active = selected.includes(option);
            return (
              <button
                key={option}
                type="button"
                onClick={() =>
                  onChange(
                    active
                      ? selected.filter((item) => item !== option)
                      : [...selected, option],
                  )
                }
                className={cn(
                  "min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors",
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--line-strong)] bg-[var(--paper)] text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
                aria-pressed={active}
              >
                {option}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (field.type === "rating") {
    const numericValue = typeof value === "number" ? value : field.min ?? 1;
    return (
      <div>
        <div className="flex items-end justify-between gap-4">
          <label className="field-label" htmlFor={inputId}>
            {field.label}
          </label>
          <span className="font-mono text-lg font-semibold text-[var(--ink)]">
            {numericValue}
            <span className="text-sm font-normal text-[var(--ink-faint)]">
              /{field.max ?? 10}
            </span>
          </span>
        </div>
        <input
          id={inputId}
          type="range"
          min={field.min ?? 1}
          max={field.max ?? 10}
          step={field.step ?? 1}
          value={numericValue}
          onChange={(event) => onChange(Number(event.target.value))}
          className="mt-3 w-full accent-[var(--ink)]"
          style={{ accentColor: color }}
        />
        <div className="mt-1 flex justify-between text-xs text-[var(--ink-faint)]">
          <span>Low</span>
          <span>High</span>
        </div>
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div>
        <label className="field-label" htmlFor={inputId}>
          {field.label}
        </label>
        <select
          id={inputId}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          className="form-input mt-2"
        >
          {field.options?.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "text") {
    return (
      <div>
        <label className="field-label" htmlFor={inputId}>
          {field.label}
        </label>
        <textarea
          id={inputId}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          className="form-input mt-2 min-h-28 resize-y py-3"
        />
      </div>
    );
  }

  return (
    <div>
      <label className="field-label" htmlFor={inputId}>
        {field.label}
      </label>
      <div className="relative mt-2">
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={typeof value === "number" ? value : ""}
          onChange={(event) =>
            onChange(
              event.target.value === "" ? "" : Number(event.target.value),
            )
          }
          className="form-input pr-20"
        />
        {field.unit ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--ink-faint)]">
            {field.unit}
          </span>
        ) : null}
      </div>
    </div>
  );
}
