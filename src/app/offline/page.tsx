import { Radio } from "lucide-react";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--canvas)] px-6">
      <div className="max-w-lg text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[var(--ink)] text-[var(--accent)]">
          <Radio className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-display text-4xl text-[var(--ink)]">
          LifeOps is offline.
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
          Previously opened workspace routes remain available from the local
          app shell. External AI is unavailable until the network returns.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--paper)]"
        >
          Open local workspace
        </Link>
      </div>
    </div>
  );
}
