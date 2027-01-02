---
paths:
  - "apps/web/**/*"
  - "apps/extension/**/*"
  - "packages/frontend/design-system/web/**/*"
  - "packages/frontend/web/**/*"
---

# Frontend UI Rules

Each rule below was written after finding the thing it forbids. The linter is the
check; this file is the list. The look itself is in
[`packages/frontend/design-system/AGENTS.md`](../../packages/frontend/design-system/AGENTS.md).

## Reach for the design system before writing markup

Before styling a `div`, check whether `@dopaminita/design-system-web` or the kit
already ships it: read `packages/frontend/design-system/web/src/index.ts` and
`packages/frontend/web/src/*/index.ts`.

| Need | Use | Not |
| --- | --- | --- |
| A whole form or a whole page that failed | `Alert variant="destructive"` | a styled `div`, a bare red paragraph |
| A read that failed | the kit's `LoadFailed`, with its retry | an empty screen |
| Something that worked | `toast.success()` | an `Alert`, an inline row |
| A field that is wrong | `Field` + `FieldError` | either of the above |
| Still loading | `Skeleton` | a centred paragraph |
| Something a person or Dopaminita says | `Bubble`, in the kit's `ChatFrame` | a card |
| A PIN | `PinInput`, through the kit's `PinEntry` | four inputs |
| Who somebody is | the kit's `GuardianPlush` or `PlushFace` | initials in a circle |
| "Are you sure?" | the kit's `ConfirmDialog` | a dialog of its own |

## A tall dialog scrolls in its body, never in its card

`DialogContent` is capped at the viewport and does not scroll. Put the middle of a
long dialog inside `DialogBody`; header and footer stay pinned as siblings. One
dialog gets one scrollbar.

## One colour vocabulary: the brand primitives

In the apps, use `text-ink-900/600/400`, `bg-surface-*`, `border-border-*`,
`--accent-*`, `--status-*`. Not shadcn's aliases (`text-muted-foreground`,
`bg-muted`), not a raw hex, not a stock Tailwind colour (`text-amber-600`), and no
`dark:` colour overrides: the tokens already invert. A colour genuinely outside
the palette becomes a named token in
`packages/frontend/design-system/web/src/styles/globals.css` with a comment saying
why.

## The design-system linter

`pnpm lint:design` runs `@shadcn/lint` through oxlint with
`packages/frontend/design-system/web/oxlint.design.json`. Biome owns correctness;
oxlint's own categories are off.

- `no-raw-colors` / `no-unknown-classes`: a class the theme does not declare.
  Always a bug, because Tailwind generates nothing for it.
- `no-arbitrary-values`: `size-[17px]` when `size-4.25` is on the scale.
- `no-restyle`: spacing, colour, shape or type overriding a component that owns it.
  Layout classes and icon colours are allowed.
- `no-inline-styles`: a `style` attribute. A value that comes from data gets a
  line-level disable, not a rewrite.

## Every component export belongs in the barrel

`packages/frontend/design-system/web/src/index.ts` re-exports everything a file in
`src/components/` exports, and the package's test fails otherwise: a missing entry
is a component that does not exist for the apps, and somebody writes it again.

## Dates and time

- Format with the locale from `useLocale()`, never `toLocaleDateString()` without
  one, never `i18n.language`.
- "Open for 14 more minutes" and its like come from the kit's `useLockWords`, so
  that the page, the popup and the block page say the same.
- The time is an input: `useNow()` (or `useLockNow()`), never `Date.now()` in
  render.

## Never ship a placeholder

If the real value is not available, render nothing. A count with no query behind it
is a placeholder, however plausible the number.

## Translate everything the user can read

Every user-facing string goes through `t()`, `aria-label`s included. When a key
stops being used, delete it from every language in the same change.

## Every product surface gets an end-to-end spec

A screen wired to the API has a spec in `e2e/tests/web/`, or in
`apps/extension/playwright/`. See [`e2e/README.md`](../../e2e/README.md).

## Dead code

Biome cannot see an exported component nothing imports. When you delete the last
caller of something, delete the thing.
