# @dopaminita/react-hooks — Agent Instructions

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) first.

It sits below the design system, which is why it is its own package and not part
of `@dopaminita/frontend-core`: the design system does not depend on the kernel.

- A hook with nothing in it but React goes here: a timer, a debounce, a
  controlled/uncontrolled pair. Look in `src/hooks/` before writing one elsewhere.
- Not a hook that touches the DOM (that one goes to the kit's `platform`), a query
  or the product. `pnpm arch` fails on any import but `react`.
- One file per hook in `src/hooks/`, exported by name from `src/index.ts`, with a
  spec in `src/__tests__/`. Nothing re-exports it.

## Before pushing

```bash
pnpm --filter @dopaminita/react-hooks test
pnpm --filter @dopaminita/react-hooks typecheck   # source-exported: no dist to build
pnpm --filter @dopaminita/react-hooks arch
```

The rules for using these hooks — one clock above the list, one
implementation — are
[`.agents/rules/frontend-architecture.md`](../../../.agents/rules/frontend-architecture.md).
