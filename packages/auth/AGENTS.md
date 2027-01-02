# @dopaminita/auth — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first, then the
> [`README.md`](README.md): the two entries and why one of them is never built.

- What both sides must agree on goes here. What only the server knows goes to
  `apps/api/src/auth/infrastructure/better-auth.config.ts`, and what only a browser
  knows to the app's `lib/auth-client.ts`.
- `src/client.ts` is left out of this package's build; the apps type check it.
  `src/session-preload.ts` too, because it touches `window`.
- What the root entry exports keeps its literal types (`as const satisfies …`), or
  Better Auth's inference on the server loosens without saying so.
- This package does not depend on `@dopaminita/frontend-core`: `AuthSession` mirrors
  its `IAuthClient` contract by shape.

See [`.agents/rules/api-config.md`](../../.agents/rules/api-config.md) for how the API mounts it.
