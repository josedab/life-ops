# Architecture

## Design goals

LifeOps optimizes for:

- local-first trust;
- deterministic analytics;
- clear ownership boundaries;
- typed data at every I/O boundary;
- replaceable persistence;
- React components that primarily render and coordinate.

## Layers

### Domain

`src/domain/` contains schemas and pure behavior:

- tracker, entry, dashboard, review, annotation, experiment, SLO, and AI-audit models;
- goal evaluation;
- date windows and local-date bucketing;
- series, distributions, baselines, correlations, data-quality checks;
- weekly review and experiment/SLO evaluation;
- CSV and ActivityWatch mapping.

Domain modules accept clocks/dates as parameters where output depends on time.

### Application

`src/application/` composes domain behavior into state transitions and view models:

- `workspaceReducer` is the authoritative pure mutation model;
- overview view-model construction;
- React context exposes commands but does not contain business calculations.

### Infrastructure

`src/infrastructure/storage/` owns browser persistence:

- `BrowserWorkspaceRepository`;
- `MemoryWorkspaceRepository` for tests;
- IndexedDB entry storage;
- v1-to-v2 migration;
- quarantine and legacy raw backup.

No React component directly opens IndexedDB.

### Presentation

`src/components/` is organized around product surfaces:

- app shell and navigation;
- capture;
- onboarding;
- overview;
- tracker workspace;
- dashboard widgets and editor;
- weekly review;
- personal lab;
- data/import flows.

Large surfaces are coordinators composed from purpose-specific modules.

### Routes

`src/app/` contains:

- page boundaries;
- three optional AI structured-output endpoints;
- PWA manifest;
- shared snapshot viewer;
- local ingest viewer.

## State flow

```text
UI command
  → AppProvider controller
  → workspaceReducer optimistic state transition
  → repository per-record persistence
  → storage notice on failure
```

Entry writes go to IndexedDB. Metadata persistence omits the entry array.

## Widget architecture

GridStack owns position, collision, responsive packing, pointer/touch dragging, resizing, and serialization.

LifeOps owns:

- typed widget definitions;
- data selectors;
- rendering;
- privacy projection;
- planner grammar.

The widget registry is the single source of truth for catalog metadata and renderer selection.

## Time and dates

`occurredAt` stores an instant.

`localDate` stores the civil day chosen at capture/import time. Analytics use `localDate` rather than rebucketing historical entries through the machine’s current timezone.

The workspace timezone is explicit in preferences.

## Error philosophy

- Invalid external input is rejected at the boundary.
- Invalid saved state is quarantined.
- Unknown future workspace versions are not coerced.
- AI failure returns a deterministic local artifact.
- Insufficient analytics evidence returns a typed suppressed state.
- UI does not turn errors into success-shaped defaults.
