import type {
  TrackerDraft,
  TrackerTemplate,
  WidgetDraft,
} from "@/lib/domain";

export const TRACKER_COLORS = [
  "#f06a47",
  "#315cdd",
  "#7056c8",
  "#e0a928",
  "#2c8b72",
  "#b05072",
  "#4779a9",
  "#b75a3d",
];

export const TRACKER_TEMPLATE_META: Record<
  TrackerTemplate,
  {
    title: string;
    description: string;
    example: string;
  }
> = {
  habit: {
    title: "Yes / no habit",
    description: "Track whether something happened on a given day.",
    example: "Meditation, vitamins, no-spend day",
  },
  quantity: {
    title: "Quantity",
    description: "Track a number that adds up or changes over time.",
    example: "Pages, glasses of water, pull-ups",
  },
  duration: {
    title: "Duration",
    description: "Track time invested in an activity.",
    example: "Study, exercise, practice",
  },
  rating: {
    title: "Rating",
    description: "Track a subjective score without turning it into a verdict.",
    example: "Mood, energy, focus, pain",
  },
  checklist: {
    title: "Checklist",
    description: "Track a small repeatable routine with several parts.",
    example: "Morning routine, cleaning reset",
  },
  journal: {
    title: "Journal",
    description: "Capture notes and review themes over time.",
    example: "Daily reflection, gratitude, symptoms",
  },
};

export function buildTrackerDraft({
  template,
  name,
  description,
  category,
  color,
  unit,
  checklistItems,
  ratingMax,
}: {
  template: TrackerTemplate;
  name: string;
  description: string;
  category: string;
  color: string;
  unit?: string;
  checklistItems?: string[];
  ratingMax?: number;
}): TrackerDraft {
  switch (template) {
    case "habit":
      return {
        name,
        description,
        category,
        color,
        icon: "check",
        kind: "habit",
        fields: [
          {
            id: "done",
            label: "Completed",
            type: "boolean",
            required: true,
          },
        ],
        primaryFieldId: "done",
        cadence: "daily",
        goal: {
          type: "frequency",
          target: 5,
          period: "week",
          direction: "at_least",
        },
      };
    case "quantity":
      return {
        name,
        description,
        category,
        color,
        icon: "target",
        kind: "quantity",
        fields: [
          {
            id: "value",
            label: "Amount",
            type: "number",
            unit: unit?.trim() || undefined,
            min: 0,
            step: 1,
            required: true,
          },
        ],
        primaryFieldId: "value",
        cadence: "daily",
        goal: {
          type: "target",
          target: 10,
          period: "day",
          direction: "at_least",
        },
      };
    case "duration":
      return {
        name,
        description,
        category,
        color,
        icon: "activity",
        kind: "duration",
        fields: [
          {
            id: "minutes",
            label: "Time",
            type: "duration",
            unit: "min",
            min: 0,
            step: 5,
            required: true,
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
      };
    case "rating":
      return {
        name,
        description,
        category,
        color,
        icon: "sparkles",
        kind: "rating",
        fields: [
          {
            id: "score",
            label: "Score",
            type: "rating",
            min: 1,
            max: ratingMax ?? 10,
            step: 1,
            required: true,
          },
          {
            id: "context",
            label: "Context",
            type: "text",
            required: false,
          },
        ],
        primaryFieldId: "score",
        cadence: "daily",
        goal: {
          type: "range",
          target: Math.ceil((ratingMax ?? 10) * 0.6),
          max: ratingMax ?? 10,
          period: "day",
          direction: "between",
        },
      };
    case "checklist":
      return {
        name,
        description,
        category,
        color,
        icon: "home",
        kind: "checklist",
        fields: [
          {
            id: "items",
            label: "Items",
            type: "multi_select",
            options:
              checklistItems?.filter(Boolean).slice(0, 12) ?? [
                "First item",
                "Second item",
              ],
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
      };
    case "journal":
      return {
        name,
        description,
        category,
        color,
        icon: "journal",
        kind: "journal",
        fields: [
          {
            id: "entry",
            label: "Reflection",
            type: "text",
            required: true,
          },
        ],
        primaryFieldId: "entry",
        cadence: "flexible",
      };
  }
}

export function buildStarterWidgets(
  trackerId: string,
  template: TrackerTemplate,
): WidgetDraft[] {
  const common = {
    trackerId,
    fieldId:
      template === "habit"
        ? "done"
        : template === "duration"
          ? "minutes"
          : template === "rating"
            ? "score"
            : template === "checklist"
              ? "items"
              : template === "journal"
                ? "entry"
                : "value",
    showGoal: true,
  };

  if (template === "journal") {
    return [
      {
        ...common,
        type: "recent_entries",
        title: "Recent reflections",
        showGoal: false,
        layout: { x: 0, y: 0, w: 8, h: 5, minW: 4, minH: 3 },
      },
      {
        ...common,
        type: "insight",
        title: "Themes to revisit",
        showGoal: false,
        layout: { x: 8, y: 0, w: 4, h: 5, minW: 3, minH: 3 },
      },
    ];
  }

  const primaryType =
    template === "habit" || template === "checklist" ? "heatmap" : "trend";
  return [
    {
      ...common,
      type: template === "habit" ? "streak" : "stat",
      title: template === "habit" ? "Current rhythm" : "Current signal",
      aggregation: template === "rating" ? "average" : "sum",
      layout: { x: 0, y: 0, w: 4, h: 2, minW: 3, minH: 2 },
    },
    {
      ...common,
      type: primaryType,
      title: template === "checklist" ? "Completion map" : "Trend over time",
      aggregation:
        template === "rating"
          ? "average"
          : template === "habit" || template === "checklist"
            ? "completion"
            : "sum",
      range: template === "habit" || template === "checklist" ? "90d" : "30d",
      layout: { x: 4, y: 0, w: 8, h: 4, minW: 5, minH: 3 },
    },
    {
      ...common,
      type: "progress",
      title: "Goal progress",
      aggregation:
        template === "habit" || template === "checklist" ? "count" : "sum",
      range: "7d",
      layout: { x: 0, y: 4, w: 5, h: 3, minW: 3, minH: 2 },
    },
    {
      ...common,
      type: template === "rating" ? "distribution" : "bars",
      title: template === "rating" ? "Score distribution" : "Recent totals",
      aggregation: template === "rating" ? "count" : "sum",
      layout: { x: 5, y: 4, w: 7, h: 3, minW: 4, minH: 3 },
    },
  ];
}
