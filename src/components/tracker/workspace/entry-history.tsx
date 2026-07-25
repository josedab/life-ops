import { Edit3, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";

import { Button } from "@/components/ui/button";
import type {
  EntryValue,
  Tracker,
  TrackerEntry,
  TrackerField,
} from "@/domain";
import { formatFieldValue } from "@/lib/utils";

export function EntryHistory({
  title,
  eyebrow,
  entries,
  tracker,
  emptyText,
  onAdd,
  onEdit,
  onDelete,
}: {
  title: string;
  eyebrow: string;
  entries: TrackerEntry[];
  tracker: Tracker;
  emptyText: string;
  onAdd?: () => void;
  onEdit: (entry: TrackerEntry) => void;
  onDelete: (entry: TrackerEntry) => void;
}) {
  return (
    <section className="mt-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-2 font-display text-4xl text-[var(--ink)]">
            {title}
          </h2>
        </div>
        <span className="font-mono text-xs text-[var(--ink-faint)]">
          {entries.length} entries
        </span>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--paper)]">
        {entries.length ? (
          <div className="divide-y divide-[var(--line)]">
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                entry={entry}
                tracker={tracker}
                onEdit={() => onEdit(entry)}
                onDelete={() => onDelete(entry)}
              />
            ))}
          </div>
        ) : (
          <div className="p-10 text-center">
            <p className="font-display text-2xl text-[var(--ink)]">
              {emptyText}
            </p>
            {onAdd ? (
              <Button className="mt-5" onClick={onAdd}>
                <Plus className="size-4" aria-hidden="true" />
                Log entry
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

function EntryRow({
  entry,
  tracker,
  onEdit,
  onDelete,
}: {
  entry: TrackerEntry;
  tracker: Tracker;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-40 items-center gap-3">
        <span
          className="size-2.5 rounded-full"
          style={{ backgroundColor: tracker.color }}
        />
        <div>
          <p className="text-sm font-semibold text-[var(--ink)]">
            {format(parseISO(entry.occurredAt), "d MMM yyyy")}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-faint)]">
            {format(parseISO(entry.occurredAt), "HH:mm")}
          </p>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
        {tracker.fields.map((field) => {
          const value = entry.values[field.id];
          return value === undefined || value === "" ? null : (
            <span
              key={field.id}
              className="rounded-full border border-[var(--line)] bg-[var(--paper-raised)] px-3 py-1.5 text-xs text-[var(--ink-muted)]"
            >
              <strong className="font-semibold text-[var(--ink)]">
                {field.label}:
              </strong>{" "}
              {formatEntryValue(value, field)}
            </span>
          );
        })}
      </div>
      {entry.note ? (
        <p className="max-w-sm text-sm italic leading-6 text-[var(--ink-muted)]">
          “{entry.note}”
        </p>
      ) : null}
      <div className="flex self-end sm:self-auto">
        <Button
          variant="ghost"
          size="icon"
          onClick={onEdit}
          aria-label={`Edit entry from ${format(parseISO(entry.occurredAt), "d MMM yyyy")}`}
        >
          <Edit3 className="size-4" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={`Delete entry from ${format(parseISO(entry.occurredAt), "d MMM yyyy")}`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}

function formatEntryValue(value: EntryValue, field: TrackerField): string {
  if (Array.isArray(value)) {
    return value.join(", ") || "None";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (typeof value === "number") {
    return formatFieldValue(value, field);
  }
  return value;
}
