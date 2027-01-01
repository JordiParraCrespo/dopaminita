# Dopaminita — Agent Instructions

Dopaminita blocks distracting apps and sites, and only a guardian's PIN opens
them again. It is a Turborepo + pnpm monorepo in TypeScript.

## Structure

```
dopaminita/
├── apps/
│   ├── api/              # NestJS REST API
│   ├── web/              # Vite + TanStack Router SPA: the owner's dashboard, the guardians' pages
│   └── extension/        # Manifest V3 Chrome extension
├── packages/
│   ├── auth/             # Better Auth config + client helpers
│   ├── backend/          # NestJS building blocks: authz, cache, core, ddd, email, i18n, queue, storage
│   ├── env/              # Root .env loader
│   ├── frontend/         # core (kernel), consumer (the product), api-client (generated), web (kit), react-hooks, design-system
│   ├── shared/           # Zod schemas, types, permissions, scopes
│   ├── translations/     # en and es
│   └── tsconfig/
├── docker/               # Compose files for development and production
└── e2e/                  # Playwright suites
```

Every `CLAUDE.md` is a symlink to the `AGENTS.md` beside it: edit `AGENTS.md`.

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
  `pnpm --filter @dopaminita/translations assemble`.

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
