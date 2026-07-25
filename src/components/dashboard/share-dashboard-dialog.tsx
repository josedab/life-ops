"use client";

import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { addDays } from "date-fns";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type {
  Dashboard,
  TimeRange,
  Tracker,
  TrackerEntry,
} from "@/lib/domain";
import {
  buildSharePreview,
  createShareSnapshot,
  encodeShareSnapshot,
  getDashboardReferencedTrackerIds,
} from "@/lib/share";

type ExpiryChoice = "1d" | "7d" | "30d" | "never";

function getExpiry(choice: ExpiryChoice): string | undefined {
  if (choice === "never") {
    return undefined;
  }
  const days = choice === "1d" ? 1 : choice === "7d" ? 7 : 30;
  return addDays(new Date(), days).toISOString();
}

export function ShareDashboardDialog({
  open,
  onClose,
  dashboard,
  trackers,
  entries,
  range,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  dashboard: Dashboard;
  trackers: Tracker[];
  entries: TrackerEntry[];
  range: TimeRange;
  onNotify?: (message: string) => void;
}) {
  const [allowedTrackerIds, setAllowedTrackerIds] = useState(() =>
    getDashboardReferencedTrackerIds(dashboard),
  );
  const [expiry, setExpiry] = useState<ExpiryChoice>("7d");
  const [redactTimeOfDay, setRedactTimeOfDay] = useState(true);
  const [roundNumbers, setRoundNumbers] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const snapshot = useMemo(() => {
    if (!open || !allowedTrackerIds.length) {
      return null;
    }
    return createShareSnapshot({
      dashboard,
      trackers,
      entries,
      range,
      policy: {
        allowedTrackerIds,
        expiresAt: getExpiry(expiry),
        redactTimeOfDay,
        roundNumbers,
      },
    });
  }, [
    allowedTrackerIds,
    dashboard,
    entries,
    expiry,
    open,
    range,
    redactTimeOfDay,
    roundNumbers,
    trackers,
  ]);
  const preview = snapshot ? buildSharePreview(snapshot) : null;
  const shareUrl =
    snapshot && typeof window !== "undefined"
      ? `${window.location.origin}/share#snapshot=${encodeShareSnapshot(snapshot)}`
      : "";
  const tooLarge = (preview?.encodedLength ?? 0) > 32_000;

  function toggleTracker(trackerId: string) {
    setAllowedTrackerIds((current) =>
      current.includes(trackerId)
        ? current.filter((id) => id !== trackerId)
        : [...current, trackerId],
    );
    setCopied(false);
  }

  async function copy() {
    if (!shareUrl || tooLarge) {
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setError(null);
      onNotify?.("Snapshot link copied");
    } catch {
      setError("Copying was blocked by the browser. Select the link manually.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share a reviewed snapshot"
      description="Choose exactly which trackers leave this browser. The preview below is the complete disclosure boundary."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Done
          </Button>
          <Button
            onClick={copy}
            disabled={!shareUrl || tooLarge || !allowedTrackerIds.length}
          >
            {copied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy reviewed link"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section>
          <p className="field-label">Included trackers</p>
          <div className="mt-2 space-y-2">
            {trackers
              .filter((tracker) => !tracker.archived)
              .map((tracker) => {
                const checked = allowedTrackerIds.includes(tracker.id);
                return (
                  <label
                    key={tracker.id}
                    className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTracker(tracker.id)}
                      className="size-4 accent-[var(--ink)]"
                    />
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: tracker.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                        {tracker.name}
                      </span>
                      <span className="block text-xs text-[var(--ink-faint)]">
                        {checked ? "Included" : "Private"}
                      </span>
                    </span>
                  </label>
                );
              })}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="share-expiry">
                Link expiry
              </label>
              <select
                id="share-expiry"
                value={expiry}
                onChange={(event) =>
                  setExpiry(event.target.value as ExpiryChoice)
                }
                className="form-input mt-2"
              >
                <option value="1d">1 day</option>
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="never">No expiry</option>
              </select>
            </div>
            <div className="space-y-2 pt-1">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-[var(--ink-muted)]">
                <input
                  type="checkbox"
                  checked={redactTimeOfDay}
                  onChange={(event) => setRedactTimeOfDay(event.target.checked)}
                  className="size-4 accent-[var(--ink)]"
                />
                Hide exact times
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-[var(--ink-muted)]">
                <input
                  type="checkbox"
                  checked={roundNumbers}
                  onChange={(event) => setRoundNumbers(event.target.checked)}
                  className="size-4 accent-[var(--ink)]"
                />
                Round numeric values
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line-strong)] bg-[var(--paper-raised)] p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Disclosure preview</p>
              <h3 className="mt-2 font-display text-2xl text-[var(--ink)]">
                Exactly what leaves this device
              </h3>
            </div>
            <ShieldCheck
              className="size-5 text-[var(--success)]"
              aria-hidden="true"
            />
          </div>

          {preview ? (
            <>
              <dl className="mt-5 grid grid-cols-3 gap-3">
                <PreviewMetric label="Trackers" value={preview.trackerNames.length} />
                <PreviewMetric label="Entries" value={preview.entryCount} />
                <PreviewMetric label="Widgets" value={preview.widgetCount} />
              </dl>
              <div className="mt-5 space-y-3">
                {preview.fields.map((item) => (
                  <div
                    key={item.tracker}
                    className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3"
                  >
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {item.tracker}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[var(--ink-faint)]">
                      {item.labels.join(", ") || "No shareable fields"}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-2 text-xs leading-5 text-[var(--ink-muted)]">
                <p className="flex items-center gap-2">
                  <LockKeyhole className="size-3.5" aria-hidden="true" />
                  Notes, journal text, implementation intentions, and labels
                  from unselected trackers are removed.
                </p>
                <p>
                  Encoded link size: {preview.encodedLength.toLocaleString()}{" "}
                  characters.
                </p>
              </div>
              {preview.warnings.map((warning) => (
                <p
                  key={warning}
                  role="alert"
                  className="mt-3 rounded-xl border border-[#d9b35f] bg-[#fff4d6] p-3 text-xs leading-5 text-[#684b0c]"
                >
                  {warning}
                </p>
              ))}
            </>
          ) : (
            <p className="mt-5 text-sm leading-6 text-[var(--ink-muted)]">
              Select at least one tracker. Nothing is shared by default.
            </p>
          )}
        </section>
      </div>

      <div className="mt-5">
        <label className="field-label" htmlFor="share-link">
          Reviewed snapshot link
        </label>
        <div className="mt-2 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Link2
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-faint)]"
              aria-hidden="true"
            />
            <input
              id="share-link"
              readOnly
              value={tooLarge ? "" : shareUrl}
              placeholder={
                tooLarge
                  ? "Snapshot too large—reduce the range or tracker selection."
                  : "Select a tracker to create a link."
              }
              onFocus={(event) => event.currentTarget.select()}
              className="form-input pl-10 font-mono text-xs"
            />
          </div>
          <Button
            variant="secondary"
            size="icon"
            disabled={!shareUrl || tooLarge}
            onClick={() => window.open(shareUrl, "_blank", "noopener,noreferrer")}
            aria-label="Preview shared dashboard"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-[var(--ink-faint)]">
        Expiry is enforced by the snapshot viewer, but a local URL-hash snapshot
        cannot be revoked after delivery. True revocation requires hosted
        capability tokens and is intentionally not simulated here.
      </p>

      {error ? (
        <p role="alert" className="mt-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}

function PreviewMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3">
      <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
        {label}
      </dt>
      <dd className="mt-2 font-mono text-lg font-semibold text-[var(--ink)]">
        {value}
      </dd>
    </div>
  );
}
