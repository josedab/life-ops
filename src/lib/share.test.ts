import { describe, expect, it } from "vitest";

import {
  buildSharePreview,
  createShareSnapshot,
  decodeShareSnapshot,
  encodeShareSnapshot,
} from "@/lib/share";
import {
  makeDashboard,
  makeEntry,
  makeTracker,
  NOW,
} from "@/test/fixtures";

describe("share snapshots", () => {
  it("includes only explicitly allowed trackers and strips sensitive values", () => {
    const privateTracker = makeTracker({
      id: "private",
      name: "Private journal",
      kind: "journal",
      fields: [
        {
          id: "text",
          label: "Reflection",
          type: "text",
          required: true,
        },
      ],
      primaryFieldId: "text",
    });
    const snapshot = createShareSnapshot({
      dashboard: makeDashboard({
        widgets: [
          ...makeDashboard().widgets,
          {
            schemaVersion: 2,
            id: "note",
            type: "note",
            title: "Private note",
            text: "secret",
            showGoal: false,
            layout: { x: 0, y: 4, w: 6, h: 3 },
          },
          {
            schemaVersion: 2,
            id: "recent",
            type: "recent_entries",
            title: "Recent",
            showGoal: false,
            layout: { x: 0, y: 4, w: 6, h: 4 },
          },
        ],
      }),
      trackers: [makeTracker(), privateTracker],
      entries: [
        makeEntry({ note: "private note" }),
        makeEntry({
          id: "private-entry",
          trackerId: "private",
          values: { text: "secret" },
        }),
      ],
      range: "all",
      policy: {
        allowedTrackerIds: ["tracker-a"],
        redactTimeOfDay: true,
        roundNumbers: true,
      },
      now: NOW,
    });

    expect(snapshot.trackers.map((tracker) => tracker.id)).toEqual([
      "tracker-a",
    ]);
    expect(snapshot.entries).toHaveLength(1);
    expect(snapshot.entries[0].note).toBeUndefined();
    expect(snapshot.entries[0].occurredAt).toBe(
      "2026-07-20T12:00:00.000Z",
    );
    expect(snapshot.dashboard.widgets.some((widget) => widget.type === "note")).toBe(
      false,
    );
    expect(JSON.stringify(snapshot)).not.toContain("secret");
  });

  it("round-trips and enforces expiry", () => {
    const snapshot = createShareSnapshot({
      dashboard: makeDashboard(),
      trackers: [makeTracker()],
      entries: [makeEntry()],
      range: "all",
      policy: {
        allowedTrackerIds: ["tracker-a"],
        redactTimeOfDay: false,
        roundNumbers: false,
        expiresAt: "2026-07-26T00:00:00.000Z",
      },
      now: NOW,
    });
    const encoded = encodeShareSnapshot(snapshot);
    expect(decodeShareSnapshot(encoded, NOW)).toEqual(snapshot);
    expect(() =>
      decodeShareSnapshot(encoded, new Date("2026-07-27T00:00:00.000Z")),
    ).toThrow("expired");
    expect(buildSharePreview(snapshot)).toMatchObject({
      entryCount: 1,
      trackerNames: ["Focus"],
    });
    expect(() => decodeShareSnapshot("garbage", NOW)).toThrow("invalid");
  });
});
