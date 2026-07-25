import {
  addDays,
  setHours,
  setMinutes,
  startOfDay,
  subDays,
} from "date-fns";

import type {
  AppState,
  Dashboard,
  DashboardWidget,
  Tracker,
  TrackerEntry,
} from "@/lib/domain";
import { getBrowserTimezone, toLocalDate } from "@/lib/domain";

function makeRng(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1_664_525 + 1_013_904_223) >>> 0;
    return value / 4_294_967_296;
  };
}

function atTime(day: Date, hour: number, minute = 0): string {
  return setMinutes(setHours(day, hour), minute).toISOString();
}

function createEntry(
  trackerId: string,
  day: Date,
  suffix: string,
  values: TrackerEntry["values"],
  note?: string,
  hour = 20,
): TrackerEntry {
  const occurredAt = atTime(day, hour, 15);
  const timezone = getBrowserTimezone();
  return {
    schemaVersion: 2,
    id: `entry-${trackerId}-${suffix}`,
    ownerId: "local-user",
    trackerId,
    occurredAt,
    localDate: toLocalDate(occurredAt, timezone),
    timezone,
    status: "logged",
    values,
    note,
    source: {
      kind: "manual",
    },
    createdAt: occurredAt,
    updatedAt: occurredAt,
  };
}

function widget(
  id: string,
  input: Omit<DashboardWidget, "schemaVersion" | "id">,
): DashboardWidget {
  return {
    schemaVersion: 2,
    id,
    ...input,
  };
}

function dashboard(
  id: string,
  title: string,
  description: string,
  category: string,
  accent: string,
  widgets: DashboardWidget[],
  timestamp: string,
): Dashboard {
  return {
    schemaVersion: 2,
    id,
    ownerId: "local-user",
    title,
    description,
    category,
    accent,
    defaultRange: "30d",
    widgets,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createSeedState(now = new Date()): AppState {
  const rng = makeRng(84_021);
  const timestamp = now.toISOString();
  const trackers: Tracker[] = [
    {
      schemaVersion: 2,
      id: "strength",
      ownerId: "local-user",
      name: "Strength training",
      description: "Gym sessions, duration, and how demanding they felt.",
      category: "Body",
      color: "#f06a47",
      icon: "activity",
      kind: "duration",
      fields: [
        {
          id: "minutes",
          label: "Training time",
          type: "duration",
          unit: "min",
          min: 0,
          step: 5,
          required: true,
        },
        {
          id: "effort",
          label: "Effort",
          type: "rating",
          min: 1,
          max: 10,
          step: 1,
          required: true,
        },
        {
          id: "focus",
          label: "Focus",
          type: "select",
          options: ["Upper body", "Lower body", "Full body", "Mobility"],
          required: false,
        },
      ],
      primaryFieldId: "minutes",
      cadence: "weekly",
      goal: {
        type: "frequency",
        target: 3,
        period: "week",
        direction: "at_least",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
    {
      schemaVersion: 2,
      id: "study",
      ownerId: "local-user",
      name: "Deep study",
      description: "Focused learning sessions without shallow work.",
      category: "Mind",
      color: "#315cdd",
      icon: "brain",
      kind: "duration",
      fields: [
        {
          id: "minutes",
          label: "Focused time",
          type: "duration",
          unit: "min",
          min: 0,
          step: 5,
          required: true,
        },
        {
          id: "topic",
          label: "Topic",
          type: "select",
          options: ["Systems", "Languages", "Product", "Reading"],
          required: false,
        },
      ],
      primaryFieldId: "minutes",
      cadence: "daily",
      goal: {
        type: "target",
        target: 60,
        period: "day",
        direction: "at_least",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
    {
      schemaVersion: 2,
      id: "chess",
      ownerId: "local-user",
      name: "Chess",
      description: "Rating movement, games played, and deliberate practice.",
      category: "Craft",
      color: "#7056c8",
      icon: "chess",
      kind: "rating",
      fields: [
        {
          id: "rating",
          label: "Rapid rating",
          type: "number",
          min: 0,
          step: 1,
          required: true,
        },
        {
          id: "games",
          label: "Games",
          type: "number",
          min: 0,
          step: 1,
          required: false,
        },
        {
          id: "result",
          label: "Session result",
          type: "select",
          options: ["Positive", "Even", "Rough"],
          required: false,
        },
      ],
      primaryFieldId: "rating",
      cadence: "flexible",
      goal: {
        type: "target",
        target: 1_600,
        period: "month",
        direction: "at_least",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
    {
      schemaVersion: 2,
      id: "mood",
      ownerId: "local-user",
      name: "Mood",
      description: "A quick, non-judgmental daily check-in.",
      category: "Wellbeing",
      color: "#e0a928",
      icon: "sparkles",
      kind: "rating",
      fields: [
        {
          id: "score",
          label: "Mood",
          type: "rating",
          min: 1,
          max: 10,
          step: 1,
          required: true,
        },
        {
          id: "tags",
          label: "What shaped today?",
          type: "multi_select",
          options: ["Calm", "Social", "Focused", "Tired", "Stressed", "Outdoors"],
          required: false,
        },
      ],
      primaryFieldId: "score",
      cadence: "daily",
      goal: {
        type: "range",
        target: 6,
        max: 10,
        period: "day",
        direction: "between",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
    {
      schemaVersion: 2,
      id: "home-reset",
      ownerId: "local-user",
      name: "Home reset",
      description: "A small closing routine that keeps the space calm.",
      category: "Home",
      color: "#2c8b72",
      icon: "home",
      kind: "checklist",
      fields: [
        {
          id: "items",
          label: "Reset items",
          type: "multi_select",
          options: ["Kitchen", "Desk", "Laundry", "Plan tomorrow"],
          required: true,
        },
      ],
      primaryFieldId: "items",
      cadence: "daily",
      goal: {
        type: "frequency",
        target: 5,
        period: "week",
        direction: "at_least",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
    {
      schemaVersion: 2,
      id: "reading",
      ownerId: "local-user",
      name: "Reading",
      description: "Pages read for curiosity rather than completion pressure.",
      category: "Mind",
      color: "#b05072",
      icon: "book",
      kind: "quantity",
      fields: [
        {
          id: "pages",
          label: "Pages",
          type: "number",
          unit: "pages",
          min: 0,
          step: 1,
          required: true,
        },
        {
          id: "book",
          label: "Book",
          type: "text",
          required: false,
        },
      ],
      primaryFieldId: "pages",
      cadence: "daily",
      goal: {
        type: "target",
        target: 20,
        period: "day",
        direction: "at_least",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
    {
      schemaVersion: 2,
      id: "sleep",
      ownerId: "local-user",
      name: "Sleep",
      description: "Hours slept and how restored the morning felt.",
      category: "Body",
      color: "#4779a9",
      icon: "moon",
      kind: "duration",
      fields: [
        {
          id: "hours",
          label: "Hours",
          type: "number",
          unit: "h",
          min: 0,
          max: 14,
          step: 0.1,
          required: true,
        },
        {
          id: "quality",
          label: "Rested",
          type: "rating",
          min: 1,
          max: 10,
          step: 1,
          required: false,
        },
      ],
      primaryFieldId: "hours",
      cadence: "daily",
      goal: {
        type: "range",
        target: 7,
        max: 9,
        period: "day",
        direction: "between",
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      archived: false,
    },
  ];

  const entries: TrackerEntry[] = [];
  const start = startOfDay(subDays(now, 89));
  let chessRating = 1_472;

  for (let index = 0; index < 90; index += 1) {
    const day = addDays(start, index);
    const dayOfWeek = day.getDay();
    const suffix = day.toISOString().slice(0, 10);
    const sleepHours = Math.round((6.3 + rng() * 2.5) * 10) / 10;
    const sleepQuality = Math.round(
      Math.min(10, Math.max(3, 4 + (sleepHours - 6) * 1.5 + rng() * 2)),
    );

    entries.push(
      createEntry(
        "sleep",
        day,
        suffix,
        { hours: sleepHours, quality: sleepQuality },
        undefined,
        8,
      ),
    );

    const trained =
      [1, 3, 5].includes(dayOfWeek) ? rng() > 0.18 : rng() > 0.91;
    if (trained) {
      const minutes = 45 + Math.round(rng() * 35);
      const focus =
        dayOfWeek === 1
          ? "Upper body"
          : dayOfWeek === 3
            ? "Lower body"
            : "Full body";
      entries.push(
        createEntry(
          "strength",
          day,
          suffix,
          {
            minutes,
            effort: 6 + Math.round(rng() * 3),
            focus,
          },
          rng() > 0.84 ? "Technique felt cleaner than last week." : undefined,
          18,
        ),
      );
    }

    if (dayOfWeek !== 0 && dayOfWeek !== 6 && rng() > 0.17) {
      entries.push(
        createEntry(
          "study",
          day,
          suffix,
          {
            minutes: 45 + Math.round(rng() * 80),
            topic: ["Systems", "Languages", "Product", "Reading"][
              Math.floor(rng() * 4)
            ],
          },
          rng() > 0.9 ? "One question to carry into tomorrow." : undefined,
          17,
        ),
      );
    }

    if (rng() > 0.42) {
      entries.push(
        createEntry(
          "reading",
          day,
          suffix,
          {
            pages: 8 + Math.round(rng() * 34),
            book: index > 46 ? "The Beginning of Infinity" : "Four Thousand Weeks",
          },
          undefined,
          22,
        ),
      );
    }

    if (rng() > 0.2) {
      const possibleItems = ["Kitchen", "Desk", "Laundry", "Plan tomorrow"];
      const completedItems = possibleItems.filter(() => rng() > 0.23);
      entries.push(
        createEntry(
          "home-reset",
          day,
          suffix,
          { items: completedItems },
          undefined,
          21,
        ),
      );
    }

    if (rng() > 0.67) {
      chessRating += Math.round((rng() - 0.43) * 18);
      entries.push(
        createEntry(
          "chess",
          day,
          suffix,
          {
            rating: chessRating,
            games: 2 + Math.floor(rng() * 5),
            result:
              rng() > 0.66 ? "Positive" : rng() > 0.35 ? "Even" : "Rough",
          },
          rng() > 0.88 ? "Review the first critical position." : undefined,
          20,
        ),
      );
    }

    const socialBoost = [5, 6].includes(dayOfWeek) ? 0.5 : 0;
    const trainingBoost = trained ? 0.7 : 0;
    const moodScore = Math.round(
      Math.min(
        10,
        Math.max(
          3,
          4.6 +
            (sleepHours - 6) * 0.65 +
            socialBoost +
            trainingBoost +
            (rng() - 0.5) * 2.3,
        ),
      ),
    );
    const moodTags = [
      moodScore >= 7 ? "Calm" : "Tired",
      trained ? "Focused" : rng() > 0.6 ? "Social" : "Outdoors",
    ];
    entries.push(
      createEntry(
        "mood",
        day,
        suffix,
        { score: moodScore, tags: moodTags },
        rng() > 0.94 ? "A slower day, but a useful one." : undefined,
        21,
      ),
    );
  }

  const dashboards: Dashboard[] = [
    dashboard(
      "whole-life",
      "Whole life pulse",
      "A calm, cross-domain read on the systems shaping your days.",
      "Overview",
      "#c9ff63",
      [
        widget("mood-stat", {
          type: "stat",
          title: "Average mood",
          trackerId: "mood",
          fieldId: "score",
          aggregation: "average",
          showGoal: true,
          layout: { x: 0, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
        }),
        widget("study-streak", {
          type: "streak",
          title: "Study rhythm",
          trackerId: "study",
          fieldId: "minutes",
          aggregation: "count",
          showGoal: true,
          layout: { x: 3, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
        }),
        widget("strength-progress", {
          type: "progress",
          title: "Training goal",
          trackerId: "strength",
          fieldId: "minutes",
          aggregation: "count",
          range: "7d",
          showGoal: true,
          layout: { x: 6, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
        }),
        widget("sleep-stat", {
          type: "stat",
          title: "Average sleep",
          trackerId: "sleep",
          fieldId: "hours",
          aggregation: "average",
          showGoal: true,
          layout: { x: 9, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
        }),
        widget("mood-trend", {
          type: "trend",
          title: "Mood over time",
          description: "Daily check-ins, with the current period left open.",
          trackerId: "mood",
          fieldId: "score",
          aggregation: "average",
          showGoal: true,
          layout: { x: 0, y: 2, w: 6, h: 4, minW: 4, minH: 3 },
        }),
        widget("study-bars", {
          type: "bars",
          title: "Focused minutes",
          trackerId: "study",
          fieldId: "minutes",
          aggregation: "sum",
          showGoal: true,
          layout: { x: 6, y: 2, w: 6, h: 4, minW: 4, minH: 3 },
        }),
        widget("strength-heatmap", {
          type: "heatmap",
          title: "Training consistency",
          trackerId: "strength",
          fieldId: "minutes",
          aggregation: "count",
          range: "90d",
          showGoal: true,
          layout: { x: 0, y: 6, w: 5, h: 4, minW: 4, minH: 3 },
        }),
        widget("sleep-mood-correlation", {
          type: "correlation",
          title: "Sleep and next-day mood",
          trackerId: "sleep",
          fieldId: "hours",
          secondaryTrackerId: "mood",
          secondaryFieldId: "score",
          aggregation: "average",
          range: "90d",
          showGoal: false,
          layout: { x: 5, y: 6, w: 7, h: 4, minW: 5, minH: 3 },
        }),
        widget("recent-signal", {
          type: "recent_entries",
          title: "Recent signals",
          showGoal: false,
          layout: { x: 0, y: 10, w: 6, h: 4, minW: 4, minH: 3 },
        }),
        widget("weekly-insight", {
          type: "insight",
          title: "Pattern worth noticing",
          trackerId: "strength",
          secondaryTrackerId: "mood",
          showGoal: false,
          layout: { x: 6, y: 10, w: 6, h: 4, minW: 4, minH: 3 },
        }),
      ],
      timestamp,
    ),
    dashboard(
      "body-baseline",
      "Body baseline",
      "Training, recovery, and the balance between them.",
      "Health",
      "#f06a47",
      [
        widget("body-strength-progress", {
          type: "progress",
          title: "Sessions this week",
          trackerId: "strength",
          fieldId: "minutes",
          aggregation: "count",
          range: "7d",
          showGoal: true,
          layout: { x: 0, y: 0, w: 4, h: 2 },
        }),
        widget("body-sleep", {
          type: "trend",
          title: "Sleep baseline",
          trackerId: "sleep",
          fieldId: "hours",
          aggregation: "average",
          showGoal: true,
          layout: { x: 4, y: 0, w: 8, h: 4 },
        }),
        widget("body-training", {
          type: "bars",
          title: "Training volume",
          trackerId: "strength",
          fieldId: "minutes",
          aggregation: "sum",
          showGoal: true,
          layout: { x: 0, y: 4, w: 7, h: 4 },
        }),
        widget("body-consistency", {
          type: "heatmap",
          title: "Session map",
          trackerId: "strength",
          fieldId: "minutes",
          aggregation: "count",
          range: "90d",
          showGoal: false,
          layout: { x: 7, y: 4, w: 5, h: 4 },
        }),
      ],
      timestamp,
    ),
    dashboard(
      "learning-loop",
      "Learning loop",
      "Focus time, reading volume, and deliberate practice.",
      "Growth",
      "#315cdd",
      [
        widget("learning-study", {
          type: "trend",
          title: "Deep study",
          trackerId: "study",
          fieldId: "minutes",
          aggregation: "sum",
          showGoal: true,
          layout: { x: 0, y: 0, w: 8, h: 4 },
        }),
        widget("learning-streak", {
          type: "streak",
          title: "Current focus streak",
          trackerId: "study",
          fieldId: "minutes",
          showGoal: true,
          layout: { x: 8, y: 0, w: 4, h: 2 },
        }),
        widget("learning-reading", {
          type: "bars",
          title: "Pages read",
          trackerId: "reading",
          fieldId: "pages",
          aggregation: "sum",
          showGoal: true,
          layout: { x: 0, y: 4, w: 6, h: 4 },
        }),
        widget("learning-chess", {
          type: "trend",
          title: "Rapid rating",
          trackerId: "chess",
          fieldId: "rating",
          aggregation: "latest",
          showGoal: true,
          layout: { x: 6, y: 4, w: 6, h: 4 },
        }),
      ],
      timestamp,
    ),
  ];

  return {
    version: 2,
    profile: {
      id: "local-user",
      displayName: "Alex",
    },
    trackers,
    entries,
    dashboards,
    annotations: [],
    weeklyReviews: [],
    experiments: [],
    slos: [],
    aiAuditLog: [],
    preferences: {
      homeRange: "30d",
      weekStartsOn: 1,
      locale: typeof navigator === "undefined" ? "en" : navigator.language,
      timezone: getBrowserTimezone(),
      onboarding: "demo",
    },
  };
}
