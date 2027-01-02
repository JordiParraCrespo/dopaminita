---
name: scaffold-feature
description: Build or change a screen of Dopaminita in apps/web or apps/extension, from the domain module to the checks that prove it. Use it whenever the user asks for a new screen, page, section, dialog, form, list or flow, describes a feature that needs interface ("let people rename a device"), has a new API endpoint that needs a screen, or asks to review or refactor a frontend feature, even if they never say "feature". Not for apps/ios, which has its own AGENTS.md.
---

# Build a frontend feature

Where things go and what may import what are
`.agents/rules/frontend-architecture.md`; forms are `forms.md`, looks are
`frontend-ui.md`, and what a screen does when things go wrong is
`edge-cases.md`. This page is only the order of work. Read the rules first.

Two features to copy from: `apps/web/src/features/locks` with
`packages/frontend/consumer/src/react/locks.queries.ts` (a chat, cards that count
down, dialogs that change something), and `apps/web/src/features/profile` (forms).

## 1. Decide the size

- Does the feature exist already? Most requests are one or two files in one that
  does.
- Do both apps draw it? Then it is the kit's, `packages/frontend/web`.
- Does the API serve it? Look in `apps/api/openapi.json`. If it does not, that
  comes first (`/scaffold-module`, `pnpm generate:api-client`). Never fake data.
- What does the API refuse? Read the controller and the entity behind each
  endpoint. A screen does not offer what would certainly be refused, or it says why.

## 2. The module leads

A missing entity, repository call or query hook goes in
`packages/frontend/consumer` before any interface:
[`packages/frontend/ARCHITECTURE.md`](../../../packages/frontend/ARCHITECTURE.md)
has the cookbook. Keys come from the module's key factory, an entity query uses
`useEntityQuery`, and a mutation writes the cache through `withCacheOnSuccess`.

## 3. Write down who draws what

List every read and every write, and for each the lowest component that draws its
result. That one calls the hook.

| Hook | Drawn by | Changes on |
| --- | --- | --- |
| `useThings()` | `sections/things.tsx` | a refetch, a new one |
| `useRemoveThing()` | `dialogs/remove-thing.tsx` | a confirmation |

Every read has four looks: loading, empty, failed and there. Failed is never
drawn as empty.

## 4. Write it

Each piece in its kind directory. Words go in
`packages/translations/{en,es}/<area>.json`, then
`pnpm --filter @dopaminita/translations assemble`. Anything that cannot be undone
goes through `ConfirmDialog`.

## 5. Prove it

```bash
pnpm check:structure && pnpm check && pnpm arch
pnpm --filter @dopaminita/web typecheck
pnpm --filter @dopaminita/web test
pnpm test:e2e -- --project=web      # a screen wired to the API has a spec in e2e/tests/web
```

Then look at it: dark and light, English and Spanish, a phone and a computer. Say
which of these you did not do.
