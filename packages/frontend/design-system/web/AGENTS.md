# @dopaminita/design-system-web — Agent Instructions

> Read the root [`CLAUDE.md`](../../../../CLAUDE.md) and the look in
> [`../AGENTS.md`](../AGENTS.md) first.

- Components follow shadcn's conventions: variants with `cva`, slots as named
  exports, `cn()` for classes, a `data-slot` on the root.
- **Everything a file of `src/components/` exports is in `src/index.ts`.**
  `scripts/check-exports.mjs` is the package's test. Apps import from the root
  (only icons by subpath), so what the barrel misses does not exist for them.
- Colours, spacing and type come from the tokens. A new colour is a new token in
  `globals.css`, with a comment that says why.
- A hook is not this package's: with only React in it, it goes to
  `@dopaminita/react-hooks`; over the browser, to the kit's `platform`.
- A component knows no product: a lock, a guardian or a request belongs to the kit.
- Look at a change on a screen, light and dark.

See [`.agents/rules/frontend-ui.md`](../../../../.agents/rules/frontend-ui.md) for how the apps use these components.
