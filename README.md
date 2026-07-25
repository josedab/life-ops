# LifeOps

LifeOps is a local-first personal observatory for flexible trackers, honest analytics, composable GridStack dashboards, and a short weekly review ritual.

It is built for people who have outgrown rigid habit apps but do not want to maintain a spreadsheet, Notion life system, or home-grown Grafana stack.

## What is implemented

- Flexible trackers for habits, quantities, durations, ratings, checklists, journals, and milestones.
- Fast adaptive capture with one-tap boolean logging, repeat-last values, yesterday/backfill shortcuts, planned entries, editing, soft deletion, and persistent undo.
- A cross-life overview with coverage, goal attainment, normalized rhythm, generic insight candidates, confidence metadata, and explicit evidence suppression.
- Tracker workspaces with trends, annotations, goals, implementation intentions, planned signals, and an auditable entry history.
- GridStack dashboard creation with drag, resize, responsive packing, serialization, and a typed widget registry.
- Deterministic local dashboard, tracker, and widget planning with optional Vercel AI Gateway enhancement.
- A weekly review that computes facts locally, stores reflection and next-week intention, and exports Markdown.
- A personal lab for life-event annotations, pre-registered experiments, honest inconclusive outcomes, and SLO-style error budgets.
- CSV import with column mapping, preview, rejected-row reasons, provenance, deduplication, and batch undo.
- ActivityWatch exported-JSON mapping and a browser-local URL ingest path for Shortcuts/Tasker-style automations.
- Explicit, privacy-reviewed share snapshots with tracker allowlists, field removal, optional time redaction, numeric rounding, expiry, and payload-size warnings.
- Versioned migrations, raw-data quarantine, IndexedDB-backed entries, backup preview, and an installable offline PWA shell.

## Product principles

1. **Progress over perfection.** Rolling baselines and goal-period attainment matter more than an unbroken streak.
2. **Silence over weak claims.** Relationships are suppressed until enough paired evidence exists.
3. **Correlation is not causation.** Every relationship includes sample size, confidence context, and non-causal language.
4. **Context before judgment.** Illness, travel, deadlines, and life changes can be annotated and excluded from baselines.
5. **Local by default.** Core functionality works without an account, database, network, or AI key.
6. **AI proposes typed artifacts.** AI never directly mutates history and never invents analytics values.
7. **Sharing is an allowlist.** Nothing leaves the browser until the exact tracker and field preview is reviewed.
8. **Inconclusive is a valid result.** Experiments and insights are allowed to say there is not enough evidence.

## Quick start

Requirements: Node.js 20.19+ or Node.js 22+, and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The first run offers three paths:

- Start with a small curated bundle.
- Start completely empty.
- Explore a fictional 90-day demo workspace.

Demo data is never silently merged into a clean workspace.

## Commands

```bash
npm run dev            # Next.js development server
npm run lint           # ESLint
npm run typecheck      # TypeScript
npm test               # Vitest unit/component/integration tests
npm run test:coverage  # Enforced V8 coverage gate
npm run test:e2e       # Playwright desktop + mobile flows
npm run build          # Production build
npm run check          # Lint + types + coverage + build
npm audit --omit=dev   # Runtime dependency audit
```

## Architecture

LifeOps follows a functional-core / imperative-shell structure:

```text
src/
├── domain/          pure schemas, analytics, reviews, experiments, ingestion
├── application/     reducers and view-model/use-case composition
├── infrastructure/  IndexedDB, migrations, quarantine, repository adapters
├── components/      React presentation and interaction
├── app/             Next.js routes and API boundaries
└── lib/             compatibility facades and focused planners/projections
```

The important dependency direction is:

```text
components/app routes → application → domain
                         ↓
                  infrastructure ports
```

Domain analytics do not import React, Next.js, browser globals, or network clients.

See:

- [Architecture](docs/architecture.md)
- [Data model and migrations](docs/data-model.md)
- [Privacy and AI boundaries](docs/privacy.md)
- [Testing](docs/testing.md)
- [Integration contracts](docs/integrations.md)

## Local persistence

The current storage format is workspace version `2`.

- Entries are stored per record in IndexedDB.
- Small workspace metadata stays in localStorage.
- A legacy `lifeops.app-state.v1` blob is migrated forward once and retained as a raw pre-migration backup.
- Parse or migration failure quarantines the original bytes and blocks writes. It never falls back to demo data.
- Deleted entries are soft-deleted so undo and future synchronization remain possible.
- Every entry records local date, timezone, status, and provenance.

Exports use a versioned backup bundle with an integrity checksum and import preview. Importing never replaces the active workspace without an explicit confirmation.

## Honest analytics

The analytics layer distinguishes:

- no observation;
- a real zero;
- coverage (days observed);
- goal attainment (observed days/periods that met the goal);
- current incomplete periods;
- insufficient overlap;
- constant series that cannot produce a coefficient.

Current deterministic capabilities include:

- lower-is-better and between-range goals;
- time-window trend comparisons;
- rolling median and interquartile baselines;
- day-of-week effects;
- lag-zero and lag-one Pearson relationships;
- Fisher-transformed confidence intervals;
- evidence gates;
- duplicate, range, stale, and future-entry data-quality checks.

LifeOps does not present these as medical, diagnostic, or causal conclusions.

## AI modes

The deterministic local planners are the required baseline.

External AI is disabled unless both a feature flag and gateway identity exist:

```bash
LIFEOPS_AI_ENABLED=true
AI_GATEWAY_MODEL=openai/gpt-5-mini
AI_GATEWAY_API_KEY=...
```

Vercel deployments may use `VERCEL_OIDC_TOKEN`.

External capabilities receive:

- the user prompt;
- eligible tracker names, categories, fields, and goals.

They do **not** receive:

- entries;
- notes;
- journal text;
- weekly reflections;
- annotations;
- trackers marked “Exclude from external AI context”.

Every generated artifact is schema-validated, reference-validated, reviewed, and persisted only after user confirmation. Calls are recorded in a local AI audit log.

## Sharing

Local sharing uses a compressed read-only snapshot in the URL hash.

Before a link exists, the user reviews:

- included tracker names;
- included fields;
- entry count;
- widget count;
- expiry;
- exact-time redaction;
- numeric rounding;
- encoded payload length.

Notes, journal text, implementation intentions, excluded trackers, and unsupported label fields are removed.

Hash snapshots are not live and cannot be revoked after delivery. Expiry is enforced by the viewer, but true revocation requires hosted capability tokens. LifeOps states this limitation explicitly rather than simulating hosted security.

## Integrations

Implemented:

- versioned JSON backup import/export;
- CSV entry import;
- ActivityWatch exported bucket mapping;
- local URL ingest into the same browser profile.

The local ingest path is intentionally not called a webhook. A browser-only app cannot honestly accept a remote server POST and persist it into IndexedDB. Generate a token in **Data & privacy**, then open:

```text
/ingest#token=TOKEN&tracker=TRACKER_ID&field=FIELD_ID&value=VALUE
```

See [Integration contracts](docs/integrations.md).

## What is intentionally not implemented

- Direct Apple Health web access (no such web API exists).
- Wearable OAuth token custody.
- Hosted accounts, sync, roles, revocable links, or coach access.
- Banking ingestion.
- Social feeds, leaderboards, XP, badges, or public profiles.
- Autonomous AI with write access to history.
- Unrestricted SQL or PromQL.
- CRDT synchronization before migrations and provenance are proven.
- A plugin SDK before an actual extension ecosystem exists.

## Quality

The repository includes:

- Vitest unit, integration, repository, migration, privacy, planner, analytics, ingestion, and component tests.
- V8 coverage thresholds on executable domain and persistence logic.
- Playwright desktop and mobile critical-flow tests.
- GitHub Actions CI for lint, types, coverage, build, runtime audit, and E2E.
- Runtime PostCSS and Sharp security overrides while upstream dependency ranges catch up.

## Hosted evolution

The local model is already shaped for a future hosted layer:

1. Replace browser repository adapters with server-backed implementations.
2. Add authentication and owner-scoped queries.
3. Move sanitized shares to random, expiring, revocable capability tokens.
4. Add last-write-wins per-record sync before considering more complex conflict resolution.
5. Store third-party OAuth tokens only after a concrete integration proves demand.

Hosted infrastructure must preserve the same migration, provenance, privacy, and typed-artifact contracts.
