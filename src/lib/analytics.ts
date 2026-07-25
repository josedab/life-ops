export * from "@/domain/analytics";

import { currentLocalDate } from "@/domain/time";

export function sortEntriesNewest<
  T extends { occurredAt: string; deletedAt?: string },
>(entries: T[]): T[] {
  return entries
    .filter((entry) => !entry.deletedAt)
    .toSorted((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

export function trackerHasEntryToday(
  trackerId: string,
  entries: Array<{
    trackerId: string;
    localDate: string;
    deletedAt?: string;
    status: "logged" | "planned";
  }>,
  now = new Date(),
  timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
): boolean {
  const today = currentLocalDate(now, timezone);
  return entries.some(
    (entry) =>
      !entry.deletedAt &&
      entry.status === "logged" &&
      entry.trackerId === trackerId &&
      entry.localDate === today,
  );
}
