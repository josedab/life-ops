"use client";

import { AlertTriangle, LockKeyhole, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";

import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import {
  decodeShareSnapshot,
  type ShareSnapshot,
} from "@/lib/share";

export function SharedDashboardPage() {
  const [snapshot, setSnapshot] = useState<ShareSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) {
        return;
      }
      try {
        const params = new URLSearchParams(window.location.hash.slice(1));
        const encoded = params.get("snapshot");
        if (!encoded) {
          throw new Error("This link does not contain a snapshot.");
        }
        setSnapshot(decodeShareSnapshot(encoded));
      } catch {
        setError(
          "This snapshot is missing, damaged, or was created by an incompatible version.",
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--canvas)] px-6 py-12">
        <div className="max-w-lg text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fff0e7] text-[var(--danger)]">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-4xl text-[var(--ink)]">
            Snapshot unavailable
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
            {error}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--paper)]"
          >
            Open LifeOps
          </Link>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--canvas)]">
        <Radio
          className="size-6 animate-pulse text-[var(--ink-muted)]"
          aria-label="Loading snapshot"
        />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--canvas)]">
      <header className="border-b border-[var(--line)] bg-[var(--paper)]">
        <div className="mx-auto flex max-w-[1700px] flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[var(--ink)] text-[var(--accent)]">
              <Radio className="size-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-xl leading-none text-[var(--ink)]">
                LifeOps
              </span>
              <span className="mt-1 block text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
                Shared snapshot
              </span>
            </span>
          </Link>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--ink-muted)]">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Read-only · notes removed · not live
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1700px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-5 border-b border-[var(--line)] pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">{snapshot.dashboard.category}</p>
            <h1 className="mt-3 font-display text-[clamp(2.5rem,5vw,5rem)] leading-[0.96] tracking-[-0.045em] text-[var(--ink)]">
              {snapshot.dashboard.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-muted)]">
              {snapshot.dashboard.description}
            </p>
          </div>
          <p className="text-xs text-[var(--ink-faint)]">
            Captured {format(parseISO(snapshot.createdAt), "d MMMM yyyy, HH:mm")}
          </p>
        </div>

        <section className="mt-5">
          <DashboardGrid
            dashboard={snapshot.dashboard}
            trackers={snapshot.trackers}
            entries={snapshot.entries}
            range={snapshot.range}
            editable={false}
          />
        </section>
      </main>
    </div>
  );
}
