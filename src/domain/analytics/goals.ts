import type { TrackerGoal } from "@/domain/tracker";
import { clamp } from "@/lib/utils";

export type GoalEvaluation = {
  hasData: boolean;
  value: number | null;
  target: number;
  max?: number;
  attainmentRatio: number | null;
  status: "met" | "missed" | "unknown";
  betterWhen: "higher" | "lower" | "in_range";
};

export function betterWhen(
  goal: TrackerGoal,
): GoalEvaluation["betterWhen"] {
  if (goal.direction === "at_most") {
    return "lower";
  }
  if (goal.direction === "between") {
    return "in_range";
  }
  return "higher";
}

export function evaluateGoal(
  goal: TrackerGoal,
  value: number | null,
): GoalEvaluation {
  if (value === null || !Number.isFinite(value)) {
    return {
      hasData: false,
      value: null,
      target: goal.target,
      max: goal.max,
      attainmentRatio: null,
      status: "unknown",
      betterWhen: betterWhen(goal),
    };
  }

  if (goal.direction === "at_most") {
    const met = value <= goal.target;
    return {
      hasData: true,
      value,
      target: goal.target,
      attainmentRatio:
        value === 0
          ? 1
          : clamp(goal.target / Math.max(value, goal.target), 0, 1),
      status: met ? "met" : "missed",
      betterWhen: "lower",
    };
  }

  if (goal.direction === "between") {
    const maximum = goal.max ?? goal.target;
    const met = value >= goal.target && value <= maximum;
    const ratio =
      value < goal.target
        ? value / goal.target
        : value > maximum
          ? maximum / value
          : 1;
    return {
      hasData: true,
      value,
      target: goal.target,
      max: maximum,
      attainmentRatio: clamp(ratio, 0, 1),
      status: met ? "met" : "missed",
      betterWhen: "in_range",
    };
  }

  return {
    hasData: true,
    value,
    target: goal.target,
    attainmentRatio: clamp(value / goal.target, 0, 1),
    status: value >= goal.target ? "met" : "missed",
    betterWhen: "higher",
  };
}
