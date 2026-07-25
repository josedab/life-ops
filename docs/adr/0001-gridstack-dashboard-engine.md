# ADR 0001: Use GridStack as the dashboard layout engine

## Status

Accepted.

## Context

Dashboard placement requires collision handling, drag/resize behavior, touch support, responsive columns, and reliable serialization. These are infrastructure concerns rather than LifeOps product differentiation.

## Decision

Use the MIT-licensed GridStack library and its official React wrapper.

LifeOps stores only stable widget IDs and canonical `{x,y,w,h}` layout data. The adapter preserves existing dimensions when GridStack omits unchanged values during serialization.

## Consequences

- LifeOps does not maintain a custom layout engine.
- Dashboard JSON remains framework-neutral.
- GridStack API upgrades require adapter tests.
- Keyboard-accessible width/height controls remain available as an alternative to drag/resize.
