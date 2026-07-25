"use client";

import { Check, FileSpreadsheet } from "lucide-react";
import { useMemo, useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  buildCsvDryRun,
  parseCsv,
  suggestCsvMapping,
  type CsvMapping,
} from "@/domain";

export function CsvImportDialog({
  open,
  onClose,
  fileName,
  text,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  fileName: string;
  text: string;
  onNotify?: (
    message: string,
    action?: { label: string; onClick: () => void },
  ) => void;
}) {
  const {
    state,
    importEntryDrafts,
    deleteEntry,
  } = useApp();
  const trackers = state.trackers.filter((tracker) => !tracker.archived);
  const parsed = useMemo(() => parseCsv(text), [text]);
  const [trackerId, setTrackerId] = useState(trackers[0]?.id ?? "");
  const tracker = trackers.find((candidate) => candidate.id === trackerId);
  const [mapping, setMapping] = useState<CsvMapping>(() =>
    tracker
      ? suggestCsvMapping(tracker, parsed.columns)
      : { occurredAtColumn: "", fieldColumns: {} },
  );
  const dryRun = tracker
    ? buildCsvDryRun({
        tracker,
        rows: parsed.rows,
        mapping,
        existingEntries: state.entries,
        fileName,
      })
    : null;

  function chooseTracker(nextTrackerId: string) {
    const next = trackers.find((candidate) => candidate.id === nextTrackerId);
    setTrackerId(nextTrackerId);
    if (next) {
      setMapping(suggestCsvMapping(next, parsed.columns));
    }
  }

  function importRows() {
    if (!dryRun?.accepted.length) {
      return;
    }
    const imported = importEntryDrafts(dryRun.accepted);
    onNotify?.(`Imported ${imported.length} CSV entries`, {
      label: "Undo",
      onClick: () => imported.forEach((entry) => deleteEntry(entry.id)),
    });
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import CSV"
      description="Map columns, inspect the dry run, and import only valid, non-duplicate rows."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={importRows}
            disabled={!dryRun?.accepted.length || !mapping.occurredAtColumn}
          >
            <Check className="size-4" aria-hidden="true" />
            Import {dryRun?.accepted.length ?? 0} rows
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4">
            <FileSpreadsheet
              className="mt-0.5 size-5 shrink-0 text-[var(--success)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                {fileName}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-faint)]">
                {parsed.rows.length} rows · {parsed.columns.length} columns
              </p>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="csv-tracker">
              Destination tracker
            </label>
            <select
              id="csv-tracker"
              value={trackerId}
              onChange={(event) => chooseTracker(event.target.value)}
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
            <label className="field-label" htmlFor="csv-date">
              Date / timestamp column
            </label>
            <select
              id="csv-date"
              value={mapping.occurredAtColumn}
              onChange={(event) =>
                setMapping((current) => ({
                  ...current,
                  occurredAtColumn: event.target.value,
                }))
              }
              className="form-input mt-2"
            >
              <option value="">Choose a column</option>
              {parsed.columns.map((column) => (
                <option key={column} value={column}>
                  {column}
                </option>
              ))}
            </select>
          </div>

          {tracker?.fields.map((field) => (
            <div key={field.id}>
              <label className="field-label" htmlFor={`csv-${field.id}`}>
                {field.label}
              </label>
              <select
                id={`csv-${field.id}`}
                value={mapping.fieldColumns[field.id] ?? ""}
                onChange={(event) =>
                  setMapping((current) => ({
                    ...current,
                    fieldColumns: {
                      ...current.fieldColumns,
                      [field.id]: event.target.value,
                    },
                  }))
                }
                className="form-input mt-2"
              >
                <option value="">Not mapped</option>
                {parsed.columns.map((column) => (
                  <option key={column} value={column}>
                    {column}
                  </option>
                ))}
              </select>
            </div>
          ))}

          <div>
            <label className="field-label" htmlFor="csv-note">
              Note column <span className="font-normal">(optional)</span>
            </label>
            <select
              id="csv-note"
              value={mapping.noteColumn ?? ""}
              onChange={(event) =>
                setMapping((current) => ({
                  ...current,
                  noteColumn: event.target.value || undefined,
                }))
              }
              className="form-input mt-2"
            >
              <option value="">Not mapped</option>
              {parsed.columns.map((column) => (
                <option key={column} value={column}>
                  {column}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section>
          <p className="eyebrow">Dry run</p>
          <dl className="mt-3 grid grid-cols-3 gap-3">
            <Metric label="Accepted" value={dryRun?.accepted.length ?? 0} />
            <Metric label="Rejected" value={dryRun?.rejected.length ?? 0} />
            <Metric label="Duplicates" value={dryRun?.duplicateCount ?? 0} />
          </dl>

          {parsed.errors.length ? (
            <div className="mt-4 rounded-xl border border-[#d9b35f] bg-[#fff4d6] p-4 text-xs leading-5 text-[#684b0c]">
              {parsed.errors.slice(0, 5).map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          ) : null}

          <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)]">
            <table className="w-full min-w-[32rem] text-left text-xs">
              <thead className="bg-[var(--paper-raised)] text-[var(--ink-faint)]">
                <tr>
                  {parsed.columns.slice(0, 6).map((column) => (
                    <th key={column} className="px-3 py-2 font-semibold">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {parsed.rows.slice(0, 5).map((row, index) => (
                  <tr key={index}>
                    {parsed.columns.slice(0, 6).map((column) => (
                      <td key={column} className="max-w-40 truncate px-3 py-2">
                        {row[column]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {dryRun?.rejected.length ? (
            <div className="mt-5">
              <p className="field-label">Rejected rows</p>
              <div className="mt-2 max-h-44 space-y-2 overflow-y-auto">
                {dryRun.rejected.slice(0, 20).map((rejected) => (
                  <div
                    key={`${rejected.row}-${rejected.reason}`}
                    className="rounded-lg border border-[var(--line)] p-3 text-xs text-[var(--ink-muted)]"
                  >
                    Row {rejected.row}: {rejected.reason}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </Modal>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--line)] p-3">
      <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
        {label}
      </dt>
      <dd className="mt-2 font-mono text-xl font-semibold text-[var(--ink)]">
        {value}
      </dd>
    </div>
  );
}
