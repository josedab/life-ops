import {
  generateText,
  NoObjectGeneratedError,
  Output,
} from "ai";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { trackerSchema } from "@/domain";
import {
  planWidgetQuery,
  widgetQueryPlanSchema,
  widgetQueryRequestSchema,
} from "@/lib/widget-query";
import { filterAIEligibleTrackers } from "@/lib/ai-privacy";
import { guardAIRequest } from "@/infrastructure/ai/request-guard";

export const maxDuration = 30;

function externalAIEnabled(): boolean {
  return (
    process.env.LIFEOPS_AI_ENABLED === "true" &&
    Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN)
  );
}

export async function POST(request: Request) {
  const rejected = guardAIRequest(request, "widget");
  if (rejected) {
    return rejected;
  }
  try {
    const raw = widgetQueryRequestSchema.parse(await request.json());
    const trackers = filterAIEligibleTrackers(
      raw.trackers.map((tracker) => trackerSchema.parse(tracker)),
    );
    if (!trackers.length) {
      return NextResponse.json(
        { error: "No AI-eligible trackers were supplied." },
        { status: 400 },
      );
    }
    const fallback = planWidgetQuery(raw.prompt, trackers);
    if (!externalAIEnabled()) {
      return NextResponse.json({ plan: fallback, source: "local-planner" });
    }
    try {
      const { output } = await generateText({
        model: process.env.AI_GATEWAY_MODEL ?? "openai/gpt-5-mini",
        output: Output.object({ schema: widgetQueryPlanSchema }),
        system:
          "Translate the request into exactly one widget from the supplied closed grammar. Use only supplied tracker and field IDs.",
        prompt: JSON.stringify({ prompt: raw.prompt, trackers }),
      });
      const plan = widgetQueryPlanSchema.parse(output);
      const validTrackerIds = new Set(trackers.map((tracker) => tracker.id));
      if (
        !plan.widget.trackerId ||
        !validTrackerIds.has(plan.widget.trackerId) ||
        (plan.widget.secondaryTrackerId &&
          !validTrackerIds.has(plan.widget.secondaryTrackerId))
      ) {
        throw new Error("Generated widget referenced an unavailable tracker");
      }
      return NextResponse.json({ plan, source: "ai-gateway" });
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        console.error("Widget AI returned invalid structured output", {
          cause: error.cause,
        });
      } else {
        console.error("Widget AI generation failed", error);
      }
      return NextResponse.json({
        plan: fallback,
        source: "local-planner-fallback",
        warning:
          "External generation was unavailable, so the private local parser created this widget.",
      });
    }
  } catch (error) {
    return NextResponse.json(
      error instanceof ZodError
        ? { error: "Invalid widget query.", details: error.issues }
        : { error: "The widget request could not be read." },
      { status: 400 },
    );
  }
}
