import type { TimeRange } from "@/domain/common";
import type { TrackerEntry } from "@/domain/entry";
import type { Tracker } from "@/domain/tracker";
import {
  aggregateValues,
  buildDailySeries,
} from "@/domain/analytics/samples";
import {
  dateFromKey,
  dateKey,
} from "@/domain/analytics/range";

export type CorrelationResult = {
  points: Array<{ x: number; y: number; date: string }>;
  coefficient: number | null;
  sampleSize: number;
  confidenceInterval: [number, number] | null;
  suppressionReason: "insufficient_overlap" | "constant_series" | null;
  lagDays: number;
};

function fisherConfidenceInterval(
  coefficient: number,
  sampleSize: number,
): [number, number] | null {
  if (sampleSize <= 3 || Math.abs(coefficient) >= 1) {
    return null;
  }
  const z = 0.5 * Math.log((1 + coefficient) / (1 - coefficient));
  const standardError = 1 / Math.sqrt(sampleSize - 3);
  const transform = (value: number) =>
    (Math.exp(2 * value) - 1) / (Math.exp(2 * value) + 1);
  return [
    Math.round(transform(z - 1.96 * standardError) * 100) / 100,
    Math.round(transform(z + 1.96 * standardError) * 100) / 100,
  ];
}

export function buildCorrelation(
  primary: Tracker,
  secondary: Tracker,
  entries: TrackerEntry[],
  range: TimeRange,
  primaryFieldId?: string,
  secondaryFieldId?: string,
  now = new Date(),
  options: { minimumSamples?: number; lagDays?: number } = {},
): CorrelationResult {
  const minimumSamples = options.minimumSamples ?? 14;
  const lagDays = options.lagDays ?? 0;
  const primarySeries = buildDailySeries(
    primary,
    entries,
    range,
    primaryFieldId,
    "average",
    now,
  );
  const secondaryMap = new Map(
    buildDailySeries(
      secondary,
      entries,
      range,
      secondaryFieldId,
      "average",
      now,
    ).map((point) => [point.date, point]),
  );
  const points = primarySeries.flatMap((point) => {
    if (!point.hasData) {
      return [];
    }
    const pairedDate = dateFromKey(point.date);
    pairedDate.setDate(pairedDate.getDate() + lagDays);
    const secondaryPoint = secondaryMap.get(dateKey(pairedDate));
    return secondaryPoint?.hasData
      ? [{ x: point.value, y: secondaryPoint.value, date: point.date }]
      : [];
  });
  if (points.length < minimumSamples) {
    return {
      points,
      coefficient: null,
      sampleSize: points.length,
      confidenceInterval: null,
      suppressionReason: "insufficient_overlap",
      lagDays,
    };
  }
  const meanX = aggregateValues(
    points.map((point) => point.x),
    "average",
  );
  const meanY = aggregateValues(
    points.map((point) => point.y),
    "average",
  );
  const numerator = points.reduce(
    (sum, point) => sum + (point.x - meanX) * (point.y - meanY),
    0,
  );
  const denominatorX = Math.sqrt(
    points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0),
  );
  const denominatorY = Math.sqrt(
    points.reduce((sum, point) => sum + (point.y - meanY) ** 2, 0),
  );
  if (!denominatorX || !denominatorY) {
    return {
      points,
      coefficient: null,
      sampleSize: points.length,
      confidenceInterval: null,
      suppressionReason: "constant_series",
      lagDays,
    };
  }
  const coefficient = numerator / (denominatorX * denominatorY);
  return {
    points,
    coefficient: Math.round(coefficient * 100) / 100,
    sampleSize: points.length,
    confidenceInterval: fisherConfidenceInterval(coefficient, points.length),
    suppressionReason: null,
    lagDays,
  };
}
