"use client";

import {
  AlertTriangle,
  Database,
  Download,
  FileSpreadsheet,
  FileUp,
  Link2,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";

import { useApp } from "@/components/app/app-provider";
import { CsvImportDialog } from "@/components/data/csv-import-dialog";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { createId, downloadTextFile } from "@/lib/utils";
import {
  createBackupBundle,
  parseBackupInput,
  previewBackup,
  type BackupBundle,
  type BackupPreview,
} from "@/lib/backup";

export function DataDialog({
  open,
  onClose,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  onNotify?: (
    message: string,
    action?: { label: string; onClick: () => void },
  ) => void;
}) {
  const {
    state,
    importState,
    resetDemo,
    markBackupComplete,
    quarantines,
    discardUnreadableState,
    removeQuarantine,
    persistenceBlocked,
    updatePreferences,
  } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [csvFile, setCsvFile] = useState<{
    name: string;
    text: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    bundle: BackupBundle;
    preview: BackupPreview;
  } | null>(null);
  const bytes = new Blob([JSON.stringify(state)]).size;

  function exportData() {
    const date = new Date().toISOString().slice(0, 10);
    const bundle = createBackupBundle(state, quarantines);
    downloadTextFile(
      `lifeops-backup-${date}.json`,
      JSON.stringify(bundle, null, 2),
    );
    markBackupComplete();
    onNotify?.("Local backup downloaded");
  }

  async function importFile(file?: File) {
    if (!file) {
      return;
    }
    try {
      const raw = await file.text();
      const bundle = parseBackupInput(raw);
      setPendingImport({
        bundle,
        preview: previewBackup(state, bundle),
      });
      setError(null);
    } catch {
      setError(
        "This file is not a valid LifeOps backup. Your existing data was not changed.",
      );
    } finally {
      if (inputRef.current) {
        inputRef.current.value = "";
      }

    }
  }

  async function confirmImport() {
    if (!pendingImport) {
      return;
    }
    await importState(JSON.stringify(pendingImport.bundle.state));
    setPendingImport(null);
    onNotify?.("Backup imported");
    onClose();
  }

  async function openCsv(file?: File) {
    if (!file) {
      return;
    }
    setCsvFile({ name: file.name, text: await file.text() });
    if (csvInputRef.current) {
      csvInputRef.current.value = "";
    }
  }

  async function reset() {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    await resetDemo();
    setResetArmed(false);
    onNotify?.("Demo data restored");
    onClose();
  }

  function downloadQuarantine(key: string, raw: string) {
    downloadTextFile(`${key}.json`, raw);
  }

  async function discardQuarantine(sourceKey: string, key: string) {
    try {
      await discardUnreadableState(sourceKey);
      removeQuarantine(key);
      onNotify?.("Unreadable data discarded");
    } catch {
      setError("The quarantined data could not be discarded.");
    }
  }

  return (
    <>
      <Modal
      open={open}
      onClose={onClose}
      title="Data & privacy"
      description="The current prototype stores everything in this browser. Nothing is uploaded to a LifeOps account."
      size="lg"
      footer={
        <Button variant="ghost" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-[var(--line)] p-5">
          <span className="grid size-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--ink)]">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 font-semibold text-[var(--ink)]">
            Browser-local by default
          </h3>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            Entries live in IndexedDB while workspace metadata stays in local
            browser storage. Sharing creates an explicit, reviewed snapshot.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--line)] p-5">
          <span className="grid size-10 place-items-center rounded-xl bg-[var(--paper-raised)] text-[var(--ink)]">
            <Database className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 font-semibold text-[var(--ink)]">
            {Math.max(1, Math.round(bytes / 1_024))} KB stored locally
          </h3>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
            {state.trackers.length} trackers, {state.entries.length} entries,
            and {state.dashboards.length} dashboards in a versioned JSON model.
          </p>
          <p className="mt-2 text-xs text-[var(--ink-faint)]">
            Last backup:{" "}
            {state.preferences.lastBackupAt
              ? new Date(state.preferences.lastBackupAt).toLocaleString()
              : "not yet exported"}
          </p>
        </section>
      </div>

      {quarantines.length ? (
        <section className="mt-6 rounded-2xl border border-[#d9b35f] bg-[#fff4d6] p-5 text-[#684b0c]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-semibold">Recovered raw data</h3>
              <p className="mt-1 text-sm leading-6">
                LifeOps could not safely parse a saved workspace. The original
                bytes were quarantined and writes are blocked until you import
                a valid backup or explicitly discard the unreadable source.
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {quarantines.map((quarantine) => (
              <div
                key={quarantine.key}
                className="flex flex-col gap-3 rounded-xl border border-[#d9b35f] bg-white/55 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {quarantine.sourceKey}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs">
                    {quarantine.reason}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      downloadQuarantine(quarantine.key, quarantine.raw)
                    }
                  >
                    <Download className="size-4" aria-hidden="true" />
                    Download raw
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      void discardQuarantine(
                        quarantine.sourceKey,
                        quarantine.key,
                      )
                    }
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Discard
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {pendingImport ? (
        <section className="mt-6 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper-raised)] p-5">
          <p className="eyebrow">Import preview</p>
          <h3 className="mt-2 font-display text-2xl text-[var(--ink)]">
            Review the replacement
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ["Trackers", pendingImport.preview.trackers],
              ["Entries", pendingImport.preview.entries],
              ["Dashboards", pendingImport.preview.dashboards],
              ["Context", pendingImport.preview.annotations],
              ["Reviews", pendingImport.preview.reviews],
            ].map(([label, counts]) => {
              const values = counts as { current: number; incoming: number };
              return (
                <div
                  key={label as string}
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3"
                >
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
                    {label as string}
                  </p>
                  <p className="mt-2 font-mono text-sm text-[var(--ink)]">
                    {values.current} → {values.incoming}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs leading-5 text-[var(--ink-muted)]">
            This replaces the current workspace after validation. Export the
            current workspace first if you may need to return to it.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPendingImport(null)}>
              Cancel import
            </Button>
            <Button onClick={() => void confirmImport()}>
              Confirm replacement
            </Button>
          </div>
        </section>
      ) : null}

      <div className="mt-6 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[var(--ink)]">
              Local automation link
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Create a browser-local token for iOS Shortcuts or Tasker links.
              This is intentionally not presented as a hosted webhook.
            </p>
            {state.preferences.ingestToken ? (
              <code className="mt-2 block max-w-full truncate rounded-lg bg-[var(--paper-raised)] px-2.5 py-1.5 text-xs text-[var(--ink-muted)]">
                /ingest#token={state.preferences.ingestToken}
                &tracker=TRACKER_ID&field=FIELD_ID&value=VALUE
              </code>
            ) : null}
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              updatePreferences({ ingestToken: createId("ingest") })
            }
          >
            <Link2 className="size-4" aria-hidden="true" />
            {state.preferences.ingestToken ? "Rotate token" : "Create token"}
          </Button>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[var(--ink)]">
              Export a complete backup
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Download portable JSON you can inspect and restore later.
            </p>
          </div>
          <Button variant="secondary" onClick={exportData}>
            <Download className="size-4" aria-hidden="true" />
            Export
          </Button>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[var(--ink)]">
              Import tracker entries from CSV
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Map columns, preview accepted and rejected rows, and deduplicate
              repeated imports.
            </p>
          </div>
          <input
            ref={csvInputRef}
            type="file"
            accept="text/csv,.csv"
            className="sr-only"
            onChange={(event) => void openCsv(event.target.files?.[0])}
          />
          <Button
            variant="secondary"
            onClick={() => csvInputRef.current?.click()}
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            Import CSV
          </Button>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[var(--ink)]">
              Import a backup
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Files are validated before replacing the current workspace.
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => importFile(event.target.files?.[0])}
          />
          <Button
            variant="secondary"
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" aria-hidden="true" />
            Import
          </Button>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[var(--ink)]">
              Restore the demo workspace
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Clears local changes and regenerates a fresh 90-day dataset.
            </p>
          </div>
          <Button variant="ghost" onClick={() => void reset()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            {resetArmed ? "Confirm reset" : "Reset demo"}
          </Button>
        </div>
      </div>

      {persistenceBlocked ? (
        <p className="mt-4 text-sm font-medium text-[var(--danger)]">
          Persistence is blocked to protect unreadable data. Download or
          resolve the recovered source before continuing.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      </Modal>
      {csvFile ? (
        <CsvImportDialog
          open
          onClose={() => setCsvFile(null)}
          fileName={csvFile.name}
          text={csvFile.text}
          onNotify={onNotify}
        />
      ) : null}
    </>
  );
}
