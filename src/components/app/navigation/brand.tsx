import { Sparkles } from "lucide-react";
import Link from "next/link";

export function Brand({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="flex items-center gap-3"
      aria-label="LifeOps home"
    >
      <span className="relative grid size-9 place-items-center overflow-hidden rounded-xl bg-[var(--ink)] text-[var(--accent)]">
        <Sparkles className="size-[1.05rem]" aria-hidden="true" />
        <span className="absolute inset-x-1.5 bottom-1 h-px bg-[var(--accent)]/55" />
      </span>
      {compact ? null : (
        <span>
          <span className="block font-display text-xl leading-none text-[var(--ink)]">
            LifeOps
          </span>
          <span className="mt-1 block text-[0.58rem] font-semibold uppercase tracking-[0.19em] text-[var(--ink-faint)]">
            Personal observatory
          </span>
        </span>
      )}
    </Link>
  );
}
