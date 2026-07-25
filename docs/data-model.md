# Data model and migrations

## Workspace version 2

Top-level state contains:

- profile;
- trackers;
- entries;
- dashboards;
- annotations;
- weekly reviews;
- experiments;
- personal SLOs;
- AI audit events;
- preferences.

Zod schemas are the runtime contract for storage, import, API, sharing, and generated artifacts.

## Entries

Every entry includes:

| Field | Purpose |
| --- | --- |
| `occurredAt` | Absolute instant. |
| `localDate` | Stable civil-day bucket. |
| `timezone` | Timezone used at capture/import. |
| `status` | `logged` or `planned`. |
| `values` | Tracker-field values. |
| `source` | Manual, import, integration, or derived provenance. |
| `deletedAt` | Soft deletion and undo. |
| `createdAt` / `updatedAt` | Audit and future merge boundary. |

Imported and integrated entries may include provider, external ID, import time, and confidence.

## Tracker goals

Goals retain the current compatible shape:

- `frequency`;
- `target`;
- `range`;
- directions `at_least`, `at_most`, and `between`.

All goal math goes through `evaluateGoal`; components do not reimplement direction semantics.

## Migrations

`migrateAppState` is forward-only:

1. Read the version without coercing the rest.
2. Reject unknown future versions.
3. Parse the known source schema.
4. Transform records.
5. Validate the complete current state.

The v1 migration:

- preserves record IDs and timestamps;
- materializes `localDate` and timezone;
- marks provenance as manual;
- upgrades tracker/dashboard/widget record versions;
- initializes new collections;
- marks the workspace as demo-origin onboarding.

## Browser storage

| Storage | Contents |
| --- | --- |
| IndexedDB `lifeops-local/entries` | Entry records and indexes. |
| localStorage `lifeops.workspace.v2` | Workspace metadata without entries. |
| localStorage `lifeops.backup.pre-v2` | Untouched legacy blob after migration. |
| localStorage `lifeops.quarantine.*` | Raw unreadable state and reason. |

## Quarantine

If current metadata or a legacy migration cannot be parsed:

- original bytes remain untouched;
- a quarantine copy is created;
- persistence is blocked;
- the user can download raw data;
- discard requires an explicit action.

Seeding demo data is never an error-recovery path.

## Backup bundle

Backup format `2` contains:

- export timestamp;
- integrity checksum;
- full current state;
- quarantined raw records.

Import performs:

1. parsing and migration;
2. checksum validation;
3. count preview;
4. explicit replacement confirmation.
