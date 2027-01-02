# @dopaminita/landing — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first, and
> [`ARCHITECTURE.md`](./ARCHITECTURE.md) for how the page is put together.

- **Words** go in `packages/translations/{en,es}/landing.json`. Dopaminita says
  them in the first person, in short sentences. A claim has to be true of the
  product: look it up before you write it.
- **No `client:*`.** It sends React to every visitor, and the test fails.
- **A page exists in every language**: `/` at `src/pages`, the rest at
  `src/pages/[lang]`. A link inside the site goes through
  `getRelativeLocaleUrl`.
- **Structured data is one graph.** A page hands its pieces to `BaseLayout`
  (`schemas`), and they say only what the page says.
- **Draw with the design system**:
  [`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md). A React
  component of it draws the same here, at build time.
- **A moving plush** is `Plush.astro`, which shows a still to whoever asked for
  less motion. Everything below the first window loads lazily.
- **A picture of an app** is `<name>-<theme>-<language>.webp` in
  `src/assets/shots`, all four of them, with made-up people. Take them again
  when the screen changes.
- **A still picture** goes through `image/Image.astro` (AVIF, then WebP), and the
  one a page opens on through `image/PriorityImage.astro`.
- A button to a store shows only while its address is set.

## Before pushing

```bash
pnpm --filter @dopaminita/landing typecheck
pnpm turbo run test --filter @dopaminita/landing   # builds first
pnpm --filter @dopaminita/landing lighthouse         # 95 or more in everything
```

Then look at it: computer and phone, both themes, both languages.
