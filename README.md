# Dopaminita

![Dopaminita holds a closed padlock in front of four sleeping apps. Your friends hold the key.](./apps/landing/public/og-en.jpg)

Your friends hold the key. Dopaminita blocks the apps and sites that eat your
day, and the only way back in is a PIN that one of your guardians gives you: a
friend, your partner, your mum.

## What is in here

| Path | What it is |
| --- | --- |
| [`apps/ios`](./apps/ios/README.md) | The iPhone app, in SwiftUI: it puts apps to sleep with Screen Time |
| [`apps/extension`](./apps/extension/README.md) | The Chrome extension, which does the same with sites |
| [`apps/web`](./apps/web/README.md) | Your dashboard, and the page where a guardian gives a PIN |
| [`apps/landing`](./apps/landing/README.md) | The page that tells people about it |
| [`apps/api`](./apps/api/README.md) | The NestJS API: accounts, guardians, requests and PINs |
| `packages/*` | What the apps share: schemas, the typed API client, the design system, the plushes, the words in English and Spanish |
| [`e2e`](./e2e/README.md) | Playwright, from the outside |
| `docker` | Postgres and Redis for development, and the production compose file |

## Run it

Node 22.22 or newer, pnpm and Docker.

```bash
pnpm install
cp .env.example .env
pnpm docker:dev                                  # Postgres and Redis
pnpm exec turbo run build --filter=@dopaminita/api...
pnpm --filter @dopaminita/api migration:run
pnpm dev                                         # http://localhost:3000, the landing on 3004
```

Then load `apps/extension/dist` in `chrome://extensions`. The iPhone app needs a
Mac with Xcode, and an iPhone to see anything fall asleep: the simulator has no
Screen Time.

[`docs/deploy.md`](./docs/deploy.md) puts all of it on a server. `AGENTS.md`
holds the conventions, and every app and package has a README of its own.
