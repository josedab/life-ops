# Privacy and AI boundaries

## Local-first defaults

Core workspace state stays in the browser. LifeOps includes no advertising SDK, product analytics SDK, or account requirement.

Browser storage remains best-effort. The UI prompts for periodic export and requests persistent browser storage after real trackers exist.

## External AI

External AI is opt-in and disabled by default.

Permitted context:

- user prompt;
- eligible tracker name;
- category;
- field definitions;
- goal definition.

Forbidden context:

- entries;
- notes;
- journal text;
- weekly reflection;
- life annotations;
- experiment results;
- trackers explicitly excluded from AI.

The model returns a schema-constrained artifact. LifeOps then validates real tracker/field references before offering a review screen.

AI never writes directly to history.

## AI audit

Local audit events record:

- capability;
- local/gateway/fallback source;
- privacy tier;
- referenced tracker IDs;
- categories of fields sent;
- warning/fallback context.

## Share projection

Sharing is an allowlist projection, not serialization of the workspace.

Always removed:

- notes;
- journal/free-text values;
- implementation intentions;
- unselected trackers;
- unsupported label/select values;
- note widgets.

Optional reductions:

- exact time removal;
- numeric rounding;
- finite viewer-enforced expiry.

The preview lists the exact trackers, fields, entries, widgets, and encoded length before a link is produced.

## Limitations

URL-hash snapshots:

- are not live;
- are not sent to the web server in HTTP requests;
- can be read by anyone holding the complete URL;
- cannot be revoked after delivery;
- may be copied before viewer-enforced expiry.

True revocation requires a hosted capability-token service and is not simulated.

## Sensitive use

LifeOps is not a medical device and does not provide diagnosis, treatment, medication, or causal health advice.

Users should avoid sharing sensitive tracker names unless the audience and link channel are trusted.
