# ADR 0002: Use IndexedDB entries with versioned metadata and quarantine

## Status

Accepted.

## Context

A single localStorage JSON blob is synchronous, size-limited, expensive to rewrite, and dangerous when schema parsing fails.

## Decision

- Store entries individually in IndexedDB.
- Store small workspace metadata in localStorage.
- Migrate v1 forward with an untouched raw backup.
- Quarantine unreadable bytes and block writes.
- Never seed demo data from an error handler.
- Keep repository ports so hosted storage can replace browser adapters later.

## Consequences

- Entry writes are asynchronous and per record.
- Migrations and repository adapters require contract tests.
- Browser storage remains best-effort, so export reminders remain necessary.
