import Papa from "papaparse";

import type {
  EntryDraft,
  EntryValue,
  Tracker,
  TrackerEntry,
  TrackerField,
} from "@/domain";

export type CsvRow = Record<string, string>;

export type ParsedCsv = {
  columns: string[];
  rows: CsvRow[];
  errors: string[];
};

export type CsvMapping = {
  occurredAtColumn: string;
  fieldColumns: Record<string, string>;
  noteColumn?: string;
};

export type CsvRejectedRow = {
  row: number;
  reason: string;
  values: CsvRow;
};

export type CsvDryRun = {
  accepted: EntryDraft[];
  rejected: CsvRejectedRow[];
  duplicateCount: number;
};

export function parseCsv(text: string): ParsedCsv {
  const result = Papa.parse<CsvRow>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });
  return {
    columns: result.meta.fields ?? [],
    rows: result.data,
    errors: result.errors.map(
      (error) => `Row ${error.row ?? "?"}: ${error.message}`,
    ),
  };
}

export function suggestCsvMapping(
  tracker: Tracker,
  columns: string[],
): CsvMapping {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const find = (candidates: string[]) =>
    columns.find((column) =>
      candidates.some((candidate) => normalize(column).includes(normalize(candidate))),
    ) ?? "";
  return {
    occurredAtColumn: find(["occurred at", "date", "timestamp", "time"]),
    noteColumn: find(["note", "notes", "context"]) || undefined,
    fieldColumns: Object.fromEntries(
      tracker.fields.map((field) => [
        field.id,
        find([field.id, field.label]),
      ]),
    ),
  };
}

function parseDate(value: string): Date | null {
  if (!value.trim()) {
    return null;
  }
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
    ? new Date(`${value.trim()}T12:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseFieldValue(
  field: TrackerField,
  raw: string,
): EntryValue | null {
  const value = raw.trim();
  if (!value) {
    return field.required ? null : "";
  }
  if (field.type === "number" || field.type === "duration" || field.type === "rating") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (field.type === "boolean") {
    if (/^(true|yes|y|1|done|complete)$/i.test(value)) {
      return true;
    }
    if (/^(false|no|n|0|not done|incomplete)$/i.test(value)) {
      return false;
    }
    return null;
  }
  if (field.type === "multi_select") {
    return value
      .split(/[|;,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return value;
}

function stableExternalId(row: CsvRow): string {
  const source = JSON.stringify(
    Object.entries(row).toSorted(([a], [b]) => a.localeCompare(b)),
  );
  let hash = 5381;
  for (const character of source) {
    hash = (hash * 33) ^ character.charCodeAt(0);
  }
  return `csv-${(hash >>> 0).toString(36)}`;
}

export function buildCsvDryRun({
  tracker,
  rows,
  mapping,
  existingEntries,
  fileName,
  now = new Date(),
}: {
  tracker: Tracker;
  rows: CsvRow[];
  mapping: CsvMapping;
  existingEntries: TrackerEntry[];
  fileName: string;
  now?: Date;
}): CsvDryRun {
  const existingExternalIds = new Set(
    existingEntries
      .filter(
        (entry) =>
          entry.source.kind === "import" &&
          entry.source.provider === `csv:${fileName}` &&
          entry.source.externalId,
      )
      .map((entry) => entry.source.externalId!),
  );
  const accepted: EntryDraft[] = [];
  const rejected: CsvRejectedRow[] = [];
  let duplicateCount = 0;

  rows.forEach((row, index) => {
    const externalId = stableExternalId(row);
    if (existingExternalIds.has(externalId)) {
      duplicateCount += 1;
      return;
    }
    const occurredAt = parseDate(row[mapping.occurredAtColumn] ?? "");
    if (!occurredAt) {
      rejected.push({
        row: index + 2,
        reason: "The mapped date could not be parsed.",
        values: row,
      });
      return;
    }
    const values: Record<string, EntryValue> = {};
    for (const field of tracker.fields) {
      const column = mapping.fieldColumns[field.id];
      const parsed = parseFieldValue(field, column ? row[column] ?? "" : "");
      if (parsed === null) {
        rejected.push({
          row: index + 2,
          reason: `${field.label} is missing or invalid.`,
          values: row,
        });
        return;
      }
      if (parsed !== "") {
        values[field.id] = parsed;
      }
    }
    accepted.push({
      trackerId: tracker.id,
      occurredAt: occurredAt.toISOString(),
      values,
      note: mapping.noteColumn
        ? row[mapping.noteColumn]?.trim() || undefined
        : undefined,
      source: {
        kind: "import",
        provider: `csv:${fileName}`,
        externalId,
        importedAt: now.toISOString(),
      },
    });
  });

  return { accepted, rejected, duplicateCount };
}
