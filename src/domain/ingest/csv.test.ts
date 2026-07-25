import { describe, expect, it } from "vitest";

import {
  buildCsvDryRun,
  mapActivityWatchExport,
  parseCsv,
  suggestCsvMapping,
} from "@/domain/ingest";
import { makeEntry, makeTracker } from "@/test/fixtures";

describe("CSV ingestion", () => {
  it("maps, validates, and deduplicates rows", () => {
    const csv = parseCsv("date,minutes,note\n2026-07-01,60,good\nbad,30,nope");
    const tracker = makeTracker();
    const mapping = suggestCsvMapping(tracker, csv.columns);
    const first = buildCsvDryRun({
      tracker,
      rows: csv.rows,
      mapping,
      existingEntries: [],
      fileName: "focus.csv",
      now: new Date("2026-07-25T00:00:00.000Z"),
    });
    expect(first.accepted).toHaveLength(1);
    expect(first.rejected).toHaveLength(1);

    const existing = makeEntry({
      source: first.accepted[0].source!,
    });
    const second = buildCsvDryRun({
      tracker,
      rows: csv.rows,
      mapping,
      existingEntries: [existing],
      fileName: "focus.csv",
    });
    expect(second.duplicateCount).toBe(1);
  });
});

describe("ActivityWatch mapper", () => {
  it("converts event duration seconds to minutes", () => {
    const signals = mapActivityWatchExport({
      trackerId: "tracker-a",
      fieldId: "minutes",
      input: [
        {
          id: "aw-watcher-window",
          events: [
            {
              id: 1,
              timestamp: "2026-07-20T12:00:00.000Z",
              duration: 120,
              data: { title: "Editor" },
            },
          ],
        },
      ],
    });
    expect(signals[0]).toMatchObject({
      values: { minutes: 2 },
      note: "Editor",
    });
  });
});
