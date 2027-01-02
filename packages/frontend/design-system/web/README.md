# @dopaminita/design-system-web

Tokens and primitives: [Base UI](https://base-ui.com/) underneath, Tailwind CSS v4
on top, in the shape of shadcn/ui.

```tsx
import { Button, Field, FieldError, PinInput } from '@dopaminita/design-system-web';
import { KeyRound } from '@dopaminita/design-system-web/icons';
```

```css
@import "@dopaminita/design-system-web/styles"; /* tokens, base layer, Inter */
```

- `src/components/` — one file per primitive, all of them in `src/index.ts`.
  `bubble`, `pin-input` and `brand-mark` are this product's own.
- `src/styles/globals.css` — the tokens, dark and light, and Inter (SIL Open Font
  License, in `src/styles/fonts/`).
- `src/lib/glyphs.ts` — the marks of the services that can be blocked, as paths:
  the iPhone app takes them from here too.
- `oxlint.design.json` — how the components may be used, for `pnpm lint:design`.

It is exported from source, so there is no build step. The look and its rules are
in [`../AGENTS.md`](../AGENTS.md).

```bash
pnpm --filter @dopaminita/design-system-web typecheck
pnpm --filter @dopaminita/design-system-web test   # every component is in the barrel
```
