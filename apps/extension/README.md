# @dopaminita/extension

The Chrome extension: it puts the sites somebody keeps away from to sleep, and
only a guardian's PIN wakes them up.

| Page | What it is for |
| --- | --- |
| **Asleep page** | What Chrome shows in place of a blocked site: ask for it, type the PIN, go in |
| **Popup** | The toolbar button (`Alt+Shift+D`): what is open and for how long, asking, locking again |
| **Options** | Signing in, the ways around the lock that are still open, theme, language |
| **Service worker** | Everything else, with no page open and nobody signed in |

[`ARCHITECTURE.md`](./ARCHITECTURE.md) says how a site falls asleep and what
somebody would try to keep it awake.

## Run it

```bash
pnpm docker:dev && pnpm dev                 # Postgres, Redis, the API and the web app
pnpm --filter @dopaminita/extension dev     # builds into apps/extension/dist on every save
```

Open `chrome://extensions`, switch on **Developer mode**, choose **Load
unpacked** and pick `apps/extension/dist`. Once is enough: it reloads itself.

The API lets an extension in by its id. An unpacked one gets its id from
`EXTENSION_PUBLIC_KEY`, and `.env.example` has a key and its id for
development. `pnpm --filter @dopaminita/extension keygen` makes another pair.

## Check it

```bash
pnpm --filter @dopaminita/extension test    # the worker and the pages, on an in-memory Chrome
pnpm --filter @dopaminita/extension build
pnpm --filter @dopaminita/extension e2e     # the built extension in a real Chrome
```

`e2e` plays the API and the blocked sites itself, so it needs nothing else
running. It uses Playwright's Chromium (`playwright install chromium`), or the
one in `CHROME_PATH`. Lint, boundaries and the rest are the repository's.

## Publishing

The extension is an unlisted item of the Chrome Web Store: who has the link can
install it, and Chrome keeps it up to date. Merging a new `version` in
`package.json` sends it (`.github/workflows/release-extension.yml`).

The store's API cannot create an item, so the first version goes by hand:

1. Build with `EXTENSION_PUBLIC_API_URL` and `EXTENSION_PUBLIC_WEB_URL` set to
   production, then `pnpm --filter @dopaminita/extension zip`, and upload
   `release/dopaminita-extension-<version>.zip` in the developer dashboard.
2. Fill in the listing, set its visibility to *Unlisted* and give
   `https://<web app>/privacy` as the privacy policy. Why it asks for what it
   asks for is in `manifest.config.ts`.
3. Put the item's id in the API's `EXTENSION_IDS` and the item's address in the
   web app's `VITE_CHROME_EXTENSION_URL`.
4. In the repository, set the variables `EXTENSION_PUBLISH_ENABLED=true`,
   `EXTENSION_PUBLIC_API_URL` and `EXTENSION_PUBLIC_WEB_URL`, and the secrets
   `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`
   and `CWS_REFRESH_TOKEN`
   ([how to get them](https://developer.chrome.com/docs/webstore/using-api)).
