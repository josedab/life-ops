# Testing

## Test pyramid

### Unit/domain

Vitest covers:

- migrations;
- reducer commands;
- goal semantics;
- ranges and samples;
- coverage versus attainment;
- trends, baselines, correlations, and evidence gates;
- data-quality checks;
- weekly reviews;
- experiment and SLO outcomes;
- sharing projection and expiry;
- CSV and ActivityWatch mapping;
- dashboard, tracker, and widget planners;
- backup integrity.

### Repository integration

The browser repository runs against `fake-indexeddb` and verifies:

- v1 migration;
- separate metadata/entry storage;
- quarantine behavior;
- individual writes;
- workspace replacement and clearing.

`MemoryWorkspaceRepository` supports component tests with the same port.

### Components

React Testing Library covers reusable capture field controls and identity-preserving entry edits.

### End to end

Playwright runs desktop Chromium and a mobile Chromium device for:

- first-run template selection;
- one-tap capture and reload persistence;
- weekly review save/export;
- explicit share preview and read-only viewer;
- delete/undo;
- command palette navigation;
- legacy v1 migration.

## Coverage

`npm run test:coverage` enforces:

- 80% lines;
- 80% statements;
- 80% functions;
- 70% branches.

The gate targets executable domain, planner, reducer, backup, and persistence modules rather than schema declarations or type-only interfaces.

## Adding tests

- Freeze time explicitly.
- Use deterministic IDs.
- Prefer domain tests over DOM tests for calculations.
- Test both positive behavior and suppression/failure behavior.
- Every migration requires a preserved old-version fixture.
- Every share-field change requires a privacy regression test.
- Every new repository adapter must pass the same behavioral contract.
