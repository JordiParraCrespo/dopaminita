# @dopaminita/landing — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first, and
> [`ARCHITECTURE.md`](./ARCHITECTURE.md) for how the page is put together.

- **Words** go in `packages/translations/{en,es}/landing.json`. Dopaminita says
  them in the first person, in short sentences. A claim has to be true of the
  product: look it up before you write it.
- **No `client:*`.** It sends React to every visitor, and the test fails.
- **Draw with the design system**:
  [`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md). A React
  component of it draws the same here, at build time.
- **A moving plush** is `Plush.astro`, which shows a still to whoever asked for
  less motion. Everything below the first window loads lazily.
- **A picture of an app** is `<name>-<theme>-<language>.webp` in
  `src/assets/shots`, all four of them, with made-up people. Take them again
  when the screen changes.
- A button to a store shows only while its address is set.

## Before pushing

```bash
pnpm --filter @dopaminita/landing typecheck
pnpm turbo run test --filter @dopaminita/landing   # builds first
```

Then look at it: computer and phone, both themes, both languages.
