import { format, parseISO } from "date-fns";

export function toLocalDate(
  occurredAt: string,
  timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
): string {
  const date = parseISO(occurredAt);

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  } catch {
    return format(date, "yyyy-MM-dd");
  }
}

export function currentLocalDate(
  now = new Date(),
  timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
): string {
  return toLocalDate(now.toISOString(), timezone);
}
