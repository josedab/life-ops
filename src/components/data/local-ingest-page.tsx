"use client";

import { Check, Link2, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { useApp } from "@/components/app/app-provider";
import { Button } from "@/components/ui/button";

const ingestPayloadSchema = z.object({
  token: z.string().min(16),
  tracker: z.string().min(1),
  field: z.string().min(1).optional(),
  value: z.string().optional(),
  values: z.string().optional(),
  occurredAt: z.string().optional(),
  note: z.string().optional(),
  externalId: z.string().optional(),
});

type IngestPayload = z.infer<typeof ingestPayloadSchema>;

function parseHash(): IngestPayload {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return ingestPayloadSchema.parse(Object.fromEntries(params));
}

export function LocalIngestPage() {
  const { state, addEntry } = useApp();
  const [payload, setPayload] = useState<IngestPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setPayload(parseHash());
      } catch {
        setError("The local ingest link is incomplete or invalid.");
      }
    });
  }, []);

  const tracker = state.trackers.find(
    (candidate) => candidate.id === payload?.tracker,
  );
  const authorized =
    Boolean(payload) &&
    Boolean(state.preferences.ingestToken) &&
    payload?.token === state.preferences.ingestToken;

  function ingest() {
    if (!payload || !tracker || !authorized) {
      return;
    }
    let values: Record<string, string | number | boolean | string[]> = {};
    try {
      if (payload.values) {
        values = JSON.parse(payload.values) as typeof values;
      } else if (payload.field && payload.value !== undefined) {
        const field = tracker.fields.find(
          (candidate) => candidate.id === payload.field,
        );
        const numeric = Number(payload.value);
        values[payload.field] =
          field &&
          ["number", "duration", "rating"].includes(field.type) &&
          Number.isFinite(numeric)
            ? numeric
            : payload.value;
      } else {
        throw new Error("No values supplied");
      }
      addEntry({
        trackerId: tracker.id,
        occurredAt: payload.occurredAt
          ? new Date(payload.occurredAt).toISOString()
          : new Date().toISOString(),
        values,
        note: payload.note,
        source: {
          kind: "integration",
          provider: "local-url",
          externalId:
            payload.externalId ??
            `url-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          importedAt: new Date().toISOString(),
        },
      });
      setSaved(true);
      setError(null);
    } catch {
      setError("The supplied values could not be converted into an entry.");
    }
  }

  return (
    <div className="mx-auto grid min-h-[80dvh] max-w-xl place-items-center px-5 py-12">
      <div className="panel w-full p-6 sm:p-8">
        <span className="grid size-11 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--ink)]">
          {authorized ? (
            <Link2 className="size-5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="size-5" aria-hidden="true" />
          )}
        </span>
        <h1 className="mt-5 font-display text-4xl text-[var(--ink)]">
          Local ingest
        </h1>
        {saved ? (
          <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-5">
            <Check className="size-5 text-[var(--success)]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
              Signal saved to {tracker?.name}.
            </p>
            <p className="mt-1 text-xs text-[var(--ink-faint)]">
              This entry was written into the current browser profile.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
              This page imports a Shortcut or automation payload into the same
              browser-local workspace. It is not a hosted webhook.
            </p>
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-4 text-sm text-[var(--ink-muted)]">
              <p>
                Tracker:{" "}
                <strong className="text-[var(--ink)]">
                  {tracker?.name ?? payload?.tracker ?? "unknown"}
                </strong>
              </p>
              <p className="mt-1">
                Token:{" "}
                <strong className="text-[var(--ink)]">
                  {authorized ? "valid" : "invalid"}
                </strong>
              </p>
            </div>
            <Button
              className="mt-5 w-full"
              onClick={ingest}
              disabled={!authorized || !tracker}
            >
              Import into this browser
            </Button>
          </>
        )}
        {error ? (
          <p role="alert" className="mt-4 text-sm font-medium text-[var(--danger)]">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
