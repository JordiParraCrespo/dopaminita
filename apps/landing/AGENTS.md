# @dopaminita/landing — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first, and
> [`ARCHITECTURE.md`](./ARCHITECTURE.md) for how the page is put together.

- **Words** go in `packages/translations/{en,es}/landing.json`. The page is about
  the people who help you stay away, and it is funny because they are: short
  sentences, spoken to you. A claim has to be true of the product: look it up
  before you write it.
- **No `client:*`.** It sends React to every visitor, and the test fails.
- **A page exists in every language**: `/` at `src/pages`, the rest at
  `src/pages/[lang]`. A link inside the site goes through
  `getRelativeLocaleUrl`.
- **Structured data is one graph.** A page hands its pieces to `BaseLayout`
  (`schemas`), and they say only what the page says.
- **The look is this page's own**: flat colours, drawn people, one theme. Start
  from the colours and the letters in `src/styles/global.css`. No chat bubbles, no
  3D, no plushes outside the pictures of the apps. This is the one place that does
  not draw with the design system of
  [`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md): only its
  icons and marks are used.
- **A drawing** comes from `studio/draw.mjs`. Change it there and run
  `pnpm --filter @dopaminita/landing draw`; `src/assets/drawings` is what it
  writes. Somebody wears the same from behind and from the front.
- **A picture of an app** is `<name>-<language>.webp` in `src/assets/shots`, in the
  light theme, with made-up people. Take them again when the screen changes.
- **A photograph or a screenshot** goes through `image/Image.astro` (AVIF, then
  WebP), and a drawing through `image/Drawing.astro`. Only what a page opens on is
  asked for at once (`isFirst`).
- A button to a store shows only while its address is set.

## Before pushing

```bash
pnpm --filter @dopaminita/landing typecheck
pnpm turbo run test --filter @dopaminita/landing   # builds first
pnpm --filter @dopaminita/landing lighthouse         # 95 or more in everything
```

Then look at it: computer and phone, both languages.
