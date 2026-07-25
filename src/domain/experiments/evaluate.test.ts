import { describe, expect, it } from "vitest";

import {
  evaluateExperiment,
  evaluateSlo,
} from "@/domain/experiments";
import type { Experiment, PersonalSlo } from "@/domain";
import { makeEntry, makeTracker } from "@/test/fixtures";

describe("experiment evaluation", () => {
  it("returns inconclusive when either window lacks evidence", () => {
    const experiment: Experiment = {
      schemaVersion: 1,
      id: "experiment-a",
      title: "Earlier focus",
      hypothesis: "Focus increases",
      trackerId: "tracker-a",
      fieldId: "minutes",
      startDate: "2026-07-10",
      endDate: "2026-07-20",
      baselineDays: 7,
      expectedDirection: "increase",
      status: "running",
      createdAt: "2026-07-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z",
    };
    const outcome = evaluateExperiment(
      experiment,
      makeTracker(),
      [makeEntry({ localDate: "2026-07-10" })],
      new Date("2026-07-21T00:00:00.000Z"),
    );
    expect(outcome?.status).toBe("inconclusive");
  });

  it("recognizes a change in the pre-registered direction", () => {
    const experiment: Experiment = {
      schemaVersion: 1,
      id: "experiment-b",
      title: "More focus",
      hypothesis: "Focus increases",
      trackerId: "tracker-a",
      fieldId: "minutes",
      startDate: "2026-07-10",
      endDate: "2026-07-16",
      baselineDays: 7,
      expectedDirection: "increase",
      status: "running",
      createdAt: "2026-07-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z",
    };
    const entries = Array.from({ length: 14 }, (_, index) => {
      const day = index + 3;
      const value = day < 10 ? 30 : 60;
      return makeEntry({
        id: `sample-${index}`,
        occurredAt: `2026-07-${String(day).padStart(2, "0")}T12:00:00.000Z`,
        localDate: `2026-07-${String(day).padStart(2, "0")}`,
        values: { minutes: value },
      });
    });
    expect(
      evaluateExperiment(
        experiment,
        makeTracker(),
        entries,
        new Date("2026-07-17T00:00:00.000Z"),
      ),
    ).toMatchObject({ status: "improved", changePercent: 100 });
  });
});

describe("SLO evaluation", () => {
  it("computes an explicit error budget", () => {
    const slo: PersonalSlo = {
      schemaVersion: 1,
      id: "slo-a",
      title: "Reliable focus",
      trackerId: "tracker-a",
      fieldId: "minutes",
      direction: "at_least",
      target: 60,
      period: "week",
      requiredSuccessRate: 75,
      windowPeriods: 4,
      active: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const values = [70, 70, 40, 70].flatMap((value, week) =>
      makeEntry({
        id: `week-${week}`,
        occurredAt: `2026-06-${String(22 + week * 7).padStart(2, "0")}T12:00:00.000Z`,
        localDate: `2026-06-${String(22 + week * 7).padStart(2, "0")}`,
        values: { minutes: value },
      }),
    );
    const result = evaluateSlo(
      slo,
      makeTracker(),
      values,
      new Date("2026-07-25T12:00:00.000Z"),
    );
    expect(result.allowedFailures).toBe(1);
    expect(result.evaluatedPeriods).toBeGreaterThan(0);
  });
});
