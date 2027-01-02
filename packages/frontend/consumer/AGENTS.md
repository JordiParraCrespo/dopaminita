# @dopaminita/frontend-consumer — Agent Instructions

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) first.

The product's logic, on top of `@dopaminita/frontend-core`. What draws it lives in
the apps and in the kit. "Add a module" is in
[`../ARCHITECTURE.md`](../ARCHITECTURE.md).

- A product hook reads `useConsumerApp().locks`. `useDopaminitaApp()` only knows
  the kernel.
- The lock changes on other people's phones, so its queries poll:
  `lockPollInterval` says how often, by what is being waited for. A new read of
  something a guardian changes says how it hears about the change.
- A PIN is never kept: not in the cache, not in storage, not in a log.
  `useGivePin` hands it to the screen that shows it and nothing else.
- Data that must not reach storage: its key in `CONSUMER_NON_PERSISTED_FEATURES`.
- No component and no DOM: the extension's background script loads this package
  without a page, and `domain-knows-no-platform` fails.
- `src/modules/` never imports `src/react/`.
- Build after changing an export: the apps import `dist/`.

See [`.agents/rules/frontend-architecture.md`](../../../.agents/rules/frontend-architecture.md)
and [`.agents/rules/client-state.md`](../../../.agents/rules/client-state.md).
