# Integration contracts

## Canonical ingestion

All external sources should map into an entry draft with:

- tracker ID;
- timestamp;
- field values;
- optional note;
- source kind/provider;
- stable external ID;
- import timestamp;
- optional confidence.

Stable external IDs provide idempotent re-import.

## CSV

The CSV importer:

1. parses headers;
2. suggests date and field mappings;
3. allows explicit remapping;
4. validates each row;
5. reports accepted, rejected, and duplicate counts;
6. previews source rows;
7. imports one provenance batch;
8. exposes immediate undo.

Repeated import of the same file/provider skips rows with matching stable external IDs.

## ActivityWatch

`mapActivityWatchExport` accepts exported bucket JSON and maps each event:

- timestamp → `occurredAt`;
- duration seconds → minutes;
- event ID → external ID;
- bucket ID → provider;
- optional title → note.

This is an import mapper, not live sync.

Live ActivityWatch synchronization would require:

- a running local daemon;
- CORS configuration;
- polling and connection state;
- a native/local companion boundary.

LifeOps does not claim those capabilities today.

## Local automation URL

Generate or rotate a local ingest token in **Data & privacy**.

Open a URL in the same browser profile:

```text
/ingest#token=TOKEN&tracker=TRACKER_ID&field=FIELD_ID&value=VALUE
```

Optional parameters:

- `occurredAt`;
- `note`;
- `externalId`;
- `values` containing JSON for multiple fields.

The user confirms the import on the page. The token is kept in the URL hash.

This works for “Open URL” automations such as iOS Shortcuts or Tasker. It is not a server webhook and cannot ingest while the browser profile is absent.

## Future adapters

Build an adapter only after a real demand signal:

1. CSV/general export.
2. ActivityWatch.
3. GitHub or WakaTime for the engineering wedge.
4. Health Connect only with an appropriate native shell.

Apple Health requires native HealthKit access; there is no general web/server API.
