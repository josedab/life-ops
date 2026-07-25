import { z } from "zod";

import {
  trackerDraftSchema,
  trackerTemplateSchema,
  type TrackerDraft,
  type TrackerTemplate,
} from "@/domain";
import {
  buildTrackerDraft,
  TRACKER_COLORS,
} from "@/lib/tracker-templates";

export const generatedTrackerPlanSchema = z.object({
  template: trackerTemplateSchema,
  draft: trackerDraftSchema,
  reasons: z.array(z.string().min(1).max(180)).min(1).max(6),
});
export type GeneratedTrackerPlan = z.infer<
  typeof generatedTrackerPlanSchema
>;

export const trackerDesignRequestSchema = z.object({
  prompt: z.string().trim().min(3).max(1_000),
});

function inferTemplate(prompt: string): TrackerTemplate {
  if (/\bsleep\b/.test(prompt)) {
    return "quantity";
  }
  if (/\b(mood|energy|pain|symptom|stress|focus|severity|rating)\b/.test(prompt)) {
    return "rating";
  }
  if (/\b(minutes|hours|duration|study|practice|exercise|gym|meditat)\b/.test(prompt)) {
    return "duration";
  }
  if (/\b(checklist|routine|steps|items)\b/.test(prompt)) {
    return "checklist";
  }
  if (/\b(journal|reflection|gratitude|notes?)\b/.test(prompt)) {
    return "journal";
  }
  if (/\b(pages|water|cups|kilomet|miles|count|quantity|sleep)\b/.test(prompt)) {
    return "quantity";
  }
  return "habit";
}

function inferName(prompt: string, template: TrackerTemplate): string {
  const candidates = [
    "migraine",
    "sleep",
    "mood",
    "energy",
    "focus",
    "study",
    "reading",
    "exercise",
    "meditation",
    "water",
    "pain",
    "symptoms",
    "cleaning",
    "gratitude",
  ];
  const match = candidates.find((candidate) => prompt.includes(candidate));
  if (match) {
    return match.charAt(0).toUpperCase() + match.slice(1);
  }
  return template === "duration"
    ? "Focused practice"
    : template === "rating"
      ? "Daily check-in"
      : template === "quantity"
        ? "Daily amount"
        : template === "checklist"
          ? "Daily routine"
          : template === "journal"
            ? "Daily reflection"
            : "New habit";
}

function enrichDraft(
  prompt: string,
  template: TrackerTemplate,
  draft: TrackerDraft,
): TrackerDraft {
  if (/\b(migraine|symptom|pain|stress|screen time|caffeine)\b/.test(prompt)) {
    return {
      ...draft,
      category: /\b(migraine|symptom|pain)\b/.test(prompt)
        ? "Health"
        : draft.category,
      goal:
        template === "rating" || template === "quantity"
          ? {
              type: "target",
              target: template === "rating" ? 3 : draft.goal?.target ?? 1,
              period: "day",
              direction: "at_most",
            }
          : draft.goal,
    };
  }
  if (/\bsleep\b/.test(prompt)) {
    return {
      ...draft,
      category: "Body",
      icon: "moon",
      fields: [
        {
          id: "hours",
          label: "Hours slept",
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
      goal: {
        type: "range",
        target: 7,
        max: 9,
        period: "day",
        direction: "between",
      },
    };
  }
  return draft;
}

export function generateTrackerLocally(prompt: string): GeneratedTrackerPlan {
  const normalized = prompt.toLowerCase();
  const template = inferTemplate(normalized);
  const name = inferName(normalized, template);
  const base = buildTrackerDraft({
    template,
    name,
    description: `Track ${name.toLowerCase()} with a schema that can evolve.`,
    category:
      template === "rating" ? "Wellbeing" : template === "duration" ? "Growth" : "Personal",
    color: TRACKER_COLORS[
      Math.abs([...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)) %
        TRACKER_COLORS.length
    ],
    unit: /\bwater|cups?\b/.test(normalized)
      ? "cups"
      : /\bpages?\b/.test(normalized)
        ? "pages"
        : undefined,
    checklistItems: ["First step", "Second step", "Close the loop"],
    ratingMax: 10,
  });
  const draft = enrichDraft(normalized, template, base);
  return generatedTrackerPlanSchema.parse({
    template,
    draft,
    reasons: [
      `Chose a ${template.replace("_", " ")} tracker from the language in the request.`,
      "Kept the schema small enough for fast daily capture.",
      draft.goal
        ? `Added a ${draft.goal.direction.replace("_", " ")} ${draft.goal.type} goal that remains editable.`
        : "Left the tracker observational without a goal.",
      "No personal entries or journal text are needed to create this proposal.",
    ],
  });
}
