# @dopaminita/tsconfig — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first. What each file is for is in the
> [`README.md`](README.md).

- A change here reaches every package: type check the whole repository after one.
- A setting only one package needs goes in that package.
- The rules in `depcruise/` are described in
  [`packages/frontend/ARCHITECTURE.md`](../frontend/ARCHITECTURE.md) and, for
  `backend-package.cjs`, in
  [`.agents/rules/backend-packages.md`](../../.agents/rules/backend-packages.md).
  `scripts/arch-rules.test.mjs` proves that each of them still catches what it is for.
