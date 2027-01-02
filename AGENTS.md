# Dopaminita — Agent Instructions

Dopaminita blocks distracting apps and sites, and only a guardian's PIN opens
them again. It is a Turborepo + pnpm monorepo in TypeScript, with an iPhone app
in Swift.

## Structure

```
dopaminita/
├── apps/
│   ├── api/              # NestJS REST API
│   ├── web/              # Vite + TanStack Router SPA: the owner's dashboard, the guardians' pages
│   ├── extension/        # Manifest V3 Chrome extension
│   ├── ios/              # SwiftUI iPhone app and its Screen Time extensions
│   └── landing/          # Astro, static, on the structure of Astro Ignite
├── packages/
│   ├── auth/             # Better Auth config + client helpers
│   ├── backend/          # NestJS building blocks: authz, cache, core, ddd, email, i18n, queue
│   ├── env/              # Root .env loader
│   ├── frontend/         # core (kernel), consumer (the product), api-client (generated), web (kit), react-hooks, design-system
│   ├── mascots/          # The plushes: pictures, clips, and the studio that makes them
│   ├── shared/           # Zod schemas, types, permissions, scopes
│   ├── translations/     # en and es
│   └── tsconfig/
├── docker/               # Compose files for development and production
├── docs/                 # How to put it on a server
└── e2e/                  # Playwright suites
```

Every `CLAUDE.md` is a symlink to the `AGENTS.md` beside it: edit `AGENTS.md`.

## What has to stay true

People hand over their keys because these hold. A change that bends one is a
decision for the owner of the product, not for whoever writes the code.

- **Silence opens nothing.** Signed out, another account, no network, a wrong
  clock, an answer nobody understands: everything stays asleep. Only a right
  PIN opens something, or a day in which nobody answered, or deleting the
  account, which the guardians are told about.
- **Adding is free, taking away needs a PIN.** That includes removing an app or
  a guardian, inviting one more, and turning the lock off.
- **The owner never gets a PIN from us.** It is shown once, to the guardian who
  gave it. No answer to the owner, no email, no notification and no log carries
  it, and the database only keeps its digest. An invitation link is shown once
  as well.
- **Nobody is their own guardian**, and the guardians hear when a device goes
  away or stops blocking.
- **What is picked on an iPhone stays there.** iOS gives us tokens that mean
  nothing elsewhere, and they are never sent.

## Conventions

- **One `.env`, at the root.** `.env.example` documents every variable. Never
  add a per-package one.
- Biome formats and lints. Commits follow Conventional Commits.
- Shared types and schemas live in `packages/shared`; Zod is the source of
  truth for DTOs.
- A test names the behaviour it protects and covers more than the happy path:
  empty, one, many, failure, a late answer.
- A comment says why, never what.
- Work goes on a branch and reaches `main` through a pull request. Stage files
  by path.

### API

Domain-Driven Hexagon: `apps/api/ARCHITECTURE.md` is the contract, and
`/scaffold-module` produces the shape. `.agents/rules/` holds the detail, each
file scoped to the code it governs.

- A new endpoint needs Swagger decorators, `@RequireScopes`, a row in
  `apps/api/src/__tests__/route-scopes.inventory.json`, and then
  `pnpm generate:api-client`.
- Errors are RFC 7807 problems. A new code needs its entry in the module's
  `domain/*.errors.ts`, an `@ApiProblemResponse` and a message under
  `errors.byCode` in every locale.

### Frontend

- Logic is split by product (`core`, `consumer`) and UI by platform (`web`).
  Routes compose, features contain. `.agents/rules/frontend-architecture.md`
  says where each thing goes.
- Reach for the design system before writing markup:
  `.agents/rules/frontend-ui.md`.
- Copy goes in `packages/translations/{locale}/{area}.json`, then
  `pnpm --filter @dopaminita/translations assemble`, and
  `pnpm --filter @dopaminita/ios resources` for the iPhone.

## Commands

```bash
pnpm dev                 # every app
pnpm build               # everything
pnpm test                # unit tests
pnpm test:integration    # the API against real Postgres and Redis (needs Docker)
pnpm test:e2e            # Playwright, against running apps
pnpm check               # Biome, with fixes
pnpm typecheck
pnpm arch                # import boundaries
pnpm check:api-structure # where an API file may live
pnpm check:structure     # where a frontend file may live
pnpm check:openapi       # the committed API document and client are current
pnpm generate:api-client
```
