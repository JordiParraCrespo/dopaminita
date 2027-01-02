# @dopaminita/frontend-web — Agent Instructions

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) first.

The kit both apps draw with. The concerns, their layers and "add a concern" are in
[`ARCHITECTURE.md`](ARCHITECTURE.md).

- A component both apps render goes in `src/<concern>/components/`, a dialog in
  `dialogs/`, a form in `forms/`, a hook in `hooks/`, a helper in `lib/` (no JSX
  there), and is exported by name from `src/<concern>/index.ts`.
- What one app needs stays in that app's `features/` until the other asks for it.
  `pnpm check:structure` refuses a copy of a kit file in an app.
- Never import `@dopaminita/frontend-consumer`. Take the data as props.
- Concerns meet at their `index.ts`, and a leaf imports no other concern.
- Words about time, an open app or a wrong PIN come from `lock/lib/lock-words.ts`
  and `pin-problem.ts`, so that both apps say the same.
- Look at a change in both apps, dark and light, in Spanish too: Spanish is
  longer.

See [`.agents/rules/frontend-architecture.md`](../../../.agents/rules/frontend-architecture.md)
and [`.agents/rules/frontend-ui.md`](../../../.agents/rules/frontend-ui.md).
