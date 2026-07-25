import type {
  AppState,
  Dashboard,
  Tracker,
  TrackerDraft,
  TrackerTemplate,
} from "@/domain";
import { buildStarterWidgets, buildTrackerDraft } from "@/lib/tracker-templates";

type StarterTracker = {
  template: TrackerTemplate;
  draft: TrackerDraft;
};

export type StarterBundle = {
  id: string;
  title: string;
  description: string;
  trackers: StarterTracker[];
};

function tracker(
  input: Parameters<typeof buildTrackerDraft>[0],
  intention?: TrackerDraft["implementationIntention"],
): StarterTracker {
  return {
    template: input.template,
    draft: {
      ...buildTrackerDraft(input),
      implementationIntention: intention,
    },
  };
}

export const STARTER_BUNDLES: StarterBundle[] = [
  {
    id: "balanced-basics",
    title: "Balanced basics",
    description:
      "Sleep, mood, movement, and focused work—the smallest useful cross-life baseline.",
    trackers: [
      tracker({
        template: "quantity",
        name: "Sleep",
        description: "Hours slept and the shape of recovery over time.",
        category: "Body",
        color: "#4779a9",
        unit: "h",
      }),
      tracker({
        template: "rating",
        name: "Mood",
        description: "A non-judgmental daily emotional check-in.",
        category: "Wellbeing",
        color: "#e0a928",
        ratingMax: 10,
      }),
      tracker(
        {
          template: "habit",
          name: "Movement",
          description: "Any deliberate movement that supports the day.",
          category: "Body",
          color: "#f06a47",
        },
        {
          cue: "After I finish work",
          action: "I will move for at least ten minutes",
        },
      ),
      tracker(
        {
          template: "duration",
          name: "Deep work",
          description: "Uninterrupted time on the work that matters.",
          category: "Mind",
          color: "#315cdd",
        },
        {
          cue: "After my first drink in the morning",
          action: "I will begin one focused block",
        },
      ),
    ],
  },
  {
    id: "gentle-wellbeing",
    title: "Gentle wellbeing",
    description:
      "Mood, energy, symptoms, and one supportive habit without gamification.",
    trackers: [
      tracker({
        template: "rating",
        name: "Mood",
        description: "How the day feels emotionally.",
        category: "Wellbeing",
        color: "#e0a928",
        ratingMax: 10,
      }),
      tracker({
        template: "rating",
        name: "Energy",
        description: "Available physical and mental energy.",
        category: "Wellbeing",
        color: "#2c8b72",
        ratingMax: 10,
      }),
      tracker({
        template: "rating",
        name: "Symptoms",
        description: "Overall symptom intensity; lower is better.",
        category: "Health",
        color: "#b05072",
        ratingMax: 10,
      }),
      tracker(
        {
          template: "habit",
          name: "Supportive routine",
          description: "One small action that tends to make tomorrow easier.",
          category: "Health",
          color: "#7056c8",
        },
        {
          cue: "When I notice the day winding down",
          action: "I will do the smallest version of my supportive routine",
        },
      ),
    ],
  },
  {
    id: "learning-loop",
    title: "Learning loop",
    description:
      "Focused practice, reading, and a shutdown routine for sustainable progress.",
    trackers: [
      tracker(
        {
          template: "duration",
          name: "Focused practice",
          description: "Deliberate practice without shallow work.",
          category: "Growth",
          color: "#315cdd",
        },
        {
          cue: "After I open my learning material",
          action: "I will complete one focused practice block",
        },
      ),
      tracker({
        template: "quantity",
        name: "Reading",
        description: "Pages read for curiosity and understanding.",
        category: "Growth",
        color: "#b05072",
        unit: "pages",
      }),
      tracker({
        template: "checklist",
        name: "Shutdown",
        description: "A short routine that closes the day cleanly.",
        category: "Home",
        color: "#2c8b72",
        checklistItems: ["Clear desk", "Capture loose tasks", "Plan tomorrow"],
      }),
    ],
  },
];

export function createStateFromStarterBundle({
  bundleId,
  now,
  idFactory,
  locale,
  timezone,
}: {
  bundleId: string;
  now: Date;
  idFactory: (prefix: string) => string;
  locale: string;
  timezone: string;
}): AppState {
  const bundle = STARTER_BUNDLES.find((candidate) => candidate.id === bundleId);
  if (!bundle) {
    throw new Error(`Unknown starter bundle: ${bundleId}`);
  }
  const timestamp = now.toISOString();
  const trackers: Tracker[] = bundle.trackers.map(({ draft }) => ({
    schemaVersion: 2,
    id: idFactory("tracker"),
    ownerId: "local-user",
    ...draft,
    excludeFromAI: false,
    archived: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
  const dashboards: Dashboard[] = trackers.map((trackerRecord, index) => {
    const source = bundle.trackers[index];
    return {
      schemaVersion: 2,
      id: idFactory("dashboard"),
      ownerId: "local-user",
      title: `${trackerRecord.name} dashboard`,
      description: `A starter lens for ${trackerRecord.name.toLowerCase()}.`,
      category: trackerRecord.category,
      accent: trackerRecord.color,
      defaultRange: "30d",
      widgets: buildStarterWidgets(
        trackerRecord.id,
        source.template,
      ).map((widget) => ({
        schemaVersion: 2,
        id: idFactory("widget"),
        ...widget,
      })),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
  return {
    version: 2,
    profile: { id: "local-user", displayName: "Alex" },
    trackers,
    entries: [],
    dashboards,
    annotations: [],
    weeklyReviews: [],
    experiments: [],
    slos: [],
    aiAuditLog: [],
    preferences: {
      homeRange: "30d",
      weekStartsOn: 1,
      locale,
      timezone,
      onboarding: "complete",
      ingestToken: idFactory("ingest"),
    },
  };
}
