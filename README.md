# Dopaminita

Your friends hold the key. Dopaminita blocks the apps and sites that eat your
day, and the only way back in is a PIN that one of your guardians gives you: a
friend, your partner, your mum.

## What is in here

| Path | What it is |
| --- | --- |
| `apps/api` | The NestJS API: accounts, guardians, requests and PINs |
| `apps/web` | The web app: your dashboard and your guardians' pages |
| `apps/extension` | The Chrome extension that blocks sites |
| `packages/*` | What the apps share: schemas, the typed API client, the design system, translations |
| `e2e` | Playwright suites against the running API and web app |
| `docker` | Postgres and Redis for development, and the production compose file |

## Run it

Node 22.22 or newer, pnpm and Docker.

```bash
pnpm install
cp .env.example .env
pnpm docker:dev                                  # Postgres and Redis
pnpm exec turbo run build --filter=@dopaminita/api...
pnpm --filter @dopaminita/api migration:run
pnpm dev                                         # http://localhost:3000
```

`AGENTS.md` holds the conventions, and every app and package has a README of
its own.
