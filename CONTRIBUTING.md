# Contributing

## Before changing code

Read:

- `docs/architecture.md`
- `docs/data-model.md`
- `docs/privacy.md`
- relevant ADRs in `docs/adr/`

## Engineering rules

- Keep domain calculations pure.
- Do not access IndexedDB directly from React components.
- Do not duplicate goal-direction math outside `evaluateGoal`.
- Do not add a generated artifact without schema and reference validation.
- Do not broaden shared data without a privacy regression test.
- Do not change a stored schema without a forward migration fixture.
- Prefer one purpose per module and direct imports over wide barrels.
- Preserve the deterministic fallback for every optional AI capability.

## Verification

```bash
npm run check
npm run test:e2e
npm audit --omit=dev
```

New behavior should include the smallest test at the lowest viable layer:

- domain unit test for calculations;
- repository test for persistence;
- component test for interaction;
- E2E only for cross-route/browser behavior.
