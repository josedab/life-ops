import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from "date-fns";

import type { TimeRange } from "@/domain/common";

export type DateWindow = {
  start: string;
  end: string;
};

export function dateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function dateFromKey(value: string): Date {
  return parseISO(`${value}T00:00:00`);
}

export function getRangeWindow(
  range: TimeRange,
  now = new Date(),
  earliestDate?: string,
): DateWindow | null {
  const end = dateKey(startOfDay(now));
  switch (range) {
    case "7d":
      return { start: dateKey(subDays(now, 6)), end };
    case "30d":
      return { start: dateKey(subDays(now, 29)), end };
    case "90d":
      return { start: dateKey(subDays(now, 89)), end };
    case "year":
      return { start: dateKey(startOfYear(now)), end };
    case "all":
      return earliestDate ? { start: earliestDate, end } : null;
  }
}

export function listDateKeys(window: DateWindow): string[] {
  return eachDayOfInterval({
    start: dateFromKey(window.start),
    end: dateFromKey(window.end),
  }).map(dateKey);
}

export function getPeriodWindow(
  date: string,
  period: "day" | "week" | "month",
  weekStartsOn: 0 | 1 = 1,
): DateWindow {
  const parsed = dateFromKey(date);
  if (period === "day") {
    return { start: date, end: date };
  }
  if (period === "week") {
    return {
      start: dateKey(startOfWeek(parsed, { weekStartsOn })),
      end: dateKey(endOfWeek(parsed, { weekStartsOn })),
    };
  }
  return {
    start: dateKey(startOfMonth(parsed)),
    end: dateKey(endOfMonth(parsed)),
  };
}

export function isDateInWindow(date: string, window: DateWindow): boolean {
  return date >= window.start && date <= window.end;
}
