import {
  generateText,
  NoObjectGeneratedError,
  Output,
} from "ai";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  generateTrackerLocally,
  generatedTrackerPlanSchema,
  trackerDesignRequestSchema,
} from "@/lib/tracker-designer";
import { guardAIRequest } from "@/infrastructure/ai/request-guard";

export const maxDuration = 30;

function externalAIEnabled(): boolean {
  return (
    process.env.LIFEOPS_AI_ENABLED === "true" &&
    Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN)
  );
}

export async function POST(request: Request) {
  const rejected = guardAIRequest(request, "tracker");
  if (rejected) {
    return rejected;
  }
  try {
    const input = trackerDesignRequestSchema.parse(await request.json());
    const fallback = generateTrackerLocally(input.prompt);
    if (!externalAIEnabled()) {
      return NextResponse.json({ plan: fallback, source: "local-planner" });
    }
    try {
      const { output } = await generateText({
        model: process.env.AI_GATEWAY_MODEL ?? "openai/gpt-5-mini",
        output: Output.object({ schema: generatedTrackerPlanSchema }),
        system:
          "Design small, humane personal tracking schemas. Never provide medical advice. Prefer 1-3 fields, editable goals, and neutral language.",
        prompt: input.prompt,
      });
      return NextResponse.json({
        plan: generatedTrackerPlanSchema.parse(output),
        source: "ai-gateway",
      });
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        console.error("Tracker AI returned invalid structured output", {
          cause: error.cause,
        });
      } else {
        console.error("Tracker AI generation failed", error);
      }
      return NextResponse.json({
        plan: fallback,
        source: "local-planner-fallback",
        warning:
          "External generation was unavailable, so the private local planner created this proposal.",
      });
    }
  } catch (error) {
    return NextResponse.json(
      error instanceof ZodError
        ? { error: "Invalid tracker design request.", details: error.issues }
        : { error: "The tracker request could not be read." },
      { status: 400 },
    );
  }
}
