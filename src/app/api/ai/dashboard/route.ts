import {
  generateText,
  NoObjectGeneratedError,
  Output,
} from "ai";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  dashboardGenerationRequestSchema,
  generateDashboardLocally,
  generatedDashboardPlanSchema,
  validateGeneratedPlanReferences,
} from "@/lib/dashboard-generator";
import { filterAIEligibleTrackers } from "@/lib/ai-privacy";
import { guardAIRequest } from "@/infrastructure/ai/request-guard";

export const maxDuration = 30;

function externalAIEnabled(): boolean {
  const hasGatewayIdentity = Boolean(
    process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN,
  );
  return process.env.LIFEOPS_AI_ENABLED === "true" && hasGatewayIdentity;
}

export async function POST(request: Request) {
  const rejected = guardAIRequest(request, "dashboard");
  if (rejected) {
    return rejected;
  }
  try {
    const input = dashboardGenerationRequestSchema.parse(await request.json());
    const trackers = filterAIEligibleTrackers(input.trackers);
    if (!trackers.length) {
      return NextResponse.json(
        { error: "No AI-eligible trackers were supplied." },
        { status: 400 },
      );
    }
    const fallback = generateDashboardLocally(input.prompt, trackers);

    if (!externalAIEnabled()) {
      return NextResponse.json({
        plan: fallback,
        source: "local-planner",
      });
    }

    try {
      const trackerContext = trackers.map((tracker) => ({
        id: tracker.id,
        name: tracker.name,
        description: tracker.description,
        category: tracker.category,
        color: tracker.color,
        kind: tracker.kind,
        primaryFieldId: tracker.primaryFieldId,
        fields: tracker.fields,
        goal: tracker.goal,
      }));
      const { output } = await generateText({
        model: process.env.AI_GATEWAY_MODEL ?? "openai/gpt-5-mini",
        output: Output.object({ schema: generatedDashboardPlanSchema }),
        system:
          "You design calm, useful personal analytics dashboards. Never invent tracker IDs or field IDs. Prefer a small number of high-signal widgets, humane language, and editable defaults. Use the provided GridStack 12-column layout fields.",
        prompt: `Create a dashboard plan for this request:\n\n${input.prompt}\n\nAvailable trackers:\n${JSON.stringify(
          trackerContext,
          null,
          2,
        )}`,
      });

      const plan = validateGeneratedPlanReferences(
        generatedDashboardPlanSchema.parse(output),
        trackers,
      );
      if (!plan.widgets.length) {
        return NextResponse.json({
          plan: fallback,
          source: "local-planner-fallback",
          warning:
            "The external model did not reference any available trackers, so a local plan was used.",
        });
      }

      return NextResponse.json({ plan, source: "ai-gateway" });
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        console.error("Dashboard AI returned invalid structured output", {
          cause: error.cause,
        });
      } else {
        console.error("Dashboard AI generation failed", error);
      }
      return NextResponse.json({
        plan: fallback,
        source: "local-planner-fallback",
        warning:
          "External generation was unavailable, so the private local planner created this draft.",
      });
    }
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid dashboard generation request.",
          details: error.issues,
        },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "The dashboard request could not be read." },
      { status: 400 },
    );
  }
}
