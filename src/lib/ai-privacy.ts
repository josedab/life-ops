import type { Tracker } from "@/domain";

export function filterAIEligibleTrackers(trackers: Tracker[]): Tracker[] {
  return trackers.filter(
    (tracker) => !tracker.archived && !tracker.excludeFromAI,
  );
}
