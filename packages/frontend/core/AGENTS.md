# @dopaminita/frontend-core — Agent Instructions

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) first.

The kernel both apps load: the session, the settings, the errors, the container
the product extends. The layers are in [`../ARCHITECTURE.md`](../ARCHITECTURE.md).

- A module belongs here only if a product about something else would need it too.
  Anything that knows a lock or a guardian goes to `../consumer`.
- A new module: `src/modules/things/` in the shape of `user-settings`, its tokens
  in `src/di/tokens.ts`, its `ContainerModule` and a getter in
  `src/di/dopaminita-app.ts`.
- A new query hook: `src/react/<module>.queries.ts` beside its key factory,
  exported by name from `src/react/index.ts`. `src/modules/` never imports
  `src/react/`.
- A mutation's cache update goes through `withCacheOnSuccess(options, update)`.
  A hand-written `onSuccess` beside `...options`, spread in the wrong order, is
  replaced by the caller's.
- Two writes to one record that can be made quickly one after the other share a
  `scope`, as `useUpdateUserSettings` does, or the first answer undoes the second.
- Responses that must never reach storage: their key in
  `KERNEL_NON_PERSISTED_FEATURES` (`src/react/persistence.ts`).
- A message for an API error is `errors.byCode.<CODE>` in every language, found
  by `createErrorMessageResolver`.
- No component, no `react-dom`, no router: `domain-knows-no-platform` fails.
- Build after changing an export: the apps import `dist/`.

See [`.agents/rules/frontend-architecture.md`](../../../.agents/rules/frontend-architecture.md)
and [`.agents/rules/client-state.md`](../../../.agents/rules/client-state.md).
