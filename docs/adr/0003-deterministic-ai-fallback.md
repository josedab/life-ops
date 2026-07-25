# ADR 0003: Deterministic planners are the required AI baseline

## Status

Accepted.

## Context

External models can be unavailable, costly, malformed, or privacy-inappropriate. Dashboard/tracker/widget generation must still work locally.

## Decision

Every generative capability has:

1. a deterministic local planner;
2. a Zod output schema;
3. optional AI Gateway enhancement;
4. referential validation;
5. a review step;
6. local audit metadata.

Models receive definitions only, never entries or journal text.

## Consequences

- AI improves language understanding but is not a runtime dependency.
- Fallback behavior is a product feature, not an error placeholder.
- New AI capabilities must produce typed artifacts rather than arbitrary prose.
