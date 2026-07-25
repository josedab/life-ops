import {
  Activity,
  BookOpen,
  Brain,
  CheckCircle2,
  CircleUserRound,
  HeartPulse,
  Home,
  Joystick,
  MoonStar,
  NotebookPen,
  Sparkles,
  Target,
  type LucideProps,
} from "lucide-react";

import type { TrackerIcon as TrackerIconName } from "@/lib/domain";

const iconMap: Record<
  TrackerIconName,
  React.ComponentType<LucideProps>
> = {
  activity: Activity,
  book: BookOpen,
  brain: Brain,
  check: CheckCircle2,
  chess: Joystick,
  heart: HeartPulse,
  home: Home,
  journal: NotebookPen,
  moon: MoonStar,
  sparkles: Sparkles,
  target: Target,
};

export function TrackerIcon({
  name,
  ...props
}: LucideProps & { name: TrackerIconName }) {
  const Icon = iconMap[name] ?? CircleUserRound;
  return <Icon {...props} />;
}
