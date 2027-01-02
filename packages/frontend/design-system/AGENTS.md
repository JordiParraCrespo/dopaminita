# design-system — Agent Instructions

One package lives here: [`web/`](./web), `@dopaminita/design-system-web`, the tokens
and primitives of every page (`apps/web`, `apps/extension`, `apps/landing`). The
iPhone app draws with SwiftUI and Apple's own glass; it shares the marks of the
services (`web/src/lib/glyphs.ts`), copied by `apps/ios/scripts/resources.mjs`.

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) first.

## The look

A quiet room with one loud character in it.

- **Surfaces, not lines.** Near-neutral greys a step of lightness apart. A
  hairline only where two things of one surface meet, a shadow only under what
  floats (dialogs, menus).
- **Full pills for whatever is pressed.** One loud button per screen, in the
  inverse colour; the rest are quiet.
- **Colour belongs to the plush, to what you say and to what is open.** Pink is
  hers, gold is the key, blue is you. A coloured heading is a bug.
- **It is a conversation.** What Dopaminita says is a bubble on the left, what you
  say is a blue one on the right, and a form is part of the chat.
- **One family**, Inter, hosted here. Weight says what matters, before size does.
- **Copy is sentence case**, short, and starts with the verb on a button.

## Working on it

- [`web/src/styles/globals.css`](./web/src/styles/globals.css) is the one
  definition: first what screens use (`--ink-*`, `--surface-*`, `--accent-*`,
  `--status-*`, `--bubble-own`), then the shadcn names aliased onto them. Change
  the brand there and components follow.
- Prefer a token to a value, and never a raw hex in a component.
- Everything written can be read on what it is written on, at 4.5 to 1:
  `pnpm --filter @dopaminita/design-system-web test` measures the tokens, and the
  browser suites go over every page.
- Both themes live in the same file. Look at a change in both, in `apps/web` and
  in the extension's popup.
