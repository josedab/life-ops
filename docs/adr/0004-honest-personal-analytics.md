# ADR 0004: Prefer suppressed or inconclusive analytics over weak claims

## Status

Accepted.

## Context

Personal data is sparse, observational, autocorrelated, and easy to overinterpret. Showing a plausible coefficient can cause more harm than showing no result.

## Decision

- Distinguish missing observations from real zeroes.
- Separate coverage from goal attainment.
- Respect lower-is-better and in-range goals.
- Require minimum paired samples before correlation.
- Include sample size and confidence context.
- Permit `insufficient_overlap`, `constant_series`, and `inconclusive` results.
- Label relationships as observational and non-causal.

## Consequences

- LifeOps will frequently decline to show an insight.
- More data does not automatically imply a recommendation.
- UI copy and tests treat suppression as expected behavior.
