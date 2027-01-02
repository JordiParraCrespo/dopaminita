# @dopaminita/shared — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first.

- The test for what goes here: would both sides still need it if the other were
  rewritten? The shape of a request and a limit, yes. A screen or a URL, no.
- **The limits of a lock are in `src/constants/lock.ts` and nowhere else.** After
  changing one, run `node apps/ios/scripts/resources.mjs`, or the iPhone keeps the
  old one.
- **Schemas state the limit and never a message.** Zod ignores the error map when a
  check brings its own words, so a sentence here speaks English to everybody. The
  forms translate from the issue: [`.agents/rules/forms.md`](../../.agents/rules/forms.md).
- A new path a browser imports needs its entry in `package.json` `exports`, with a
  `dopaminita-source` condition as the others have
  (`src/__tests__/exports.spec.ts` checks it), and one in `optimizeDeps.include` of
  each app's `vite.config.ts`.
- A schema that changes a route: `pnpm generate:api-client`.
- `permissions/` and `scopes/` are explained in
  [`.agents/rules/rbac-roles.md`](../../.agents/rules/rbac-roles.md) and
  [`.agents/rules/scopes-and-credentials.md`](../../.agents/rules/scopes-and-credentials.md).
