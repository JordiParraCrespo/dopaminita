# @dopaminita/web

Two things in one single-page app:

- **The owner's side**, behind an account: the chat with Dopaminita where you ask
  for an app, what is blocked, who holds the key, your devices, the settings.
- **The guardian's page**, `/g/<id>`, which needs neither an account nor an app: an
  invitation, what the owner asks for, a yes with its PIN, a no. It can be added to
  the home screen, and it gets notifications.

## Run it

```bash
pnpm docker:dev                        # Postgres and Redis
pnpm --filter @dopaminita/api dev
pnpm --filter @dopaminita/web dev      # http://localhost:3000
```

Settings come from the root `.env`. Both the development server and `preview` pass
`/api` on to the API, so the session cookie stays on one origin; set `VITE_API_URL`
only when the API is on another one.

```bash
pnpm --filter @dopaminita/web test
pnpm --filter @dopaminita/web arch
pnpm --filter @dopaminita/web build && pnpm check:bundle
pnpm --filter @dopaminita/e2e e2e:web
```

## Where things are

```
src/
├── routes/       # a file per URL: what guards it and what it mounts
├── features/     # auth, locks, guardianship, profile, public
├── providers/    # the container and the query cache
├── lib/          # settings only: dopaminita.ts, auth-client.ts, nav.ts
└── styles/
public/
├── guardian-sw.js        # shows a guardian's notifications
├── theme-init.js         # the theme, before the first paint
├── zod-init.js           # no code from text, which the server's policy forbids
└── session-preload.js    # asks who is signed in, before the app has loaded
```

What the extension draws too is in `packages/frontend/web`, and all logic is in
`packages/frontend/consumer`. The layers are in
[`ARCHITECTURE.md`](./ARCHITECTURE.md).
