# @dopaminita/e2e

The product from the outside, driven by Playwright. Every test makes its own
account, so they run side by side and leave nothing to put back.

| Project | What it drives |
| --- | --- |
| `api` | Signing up, in and out, resets, verification, two steps, sessions and permissions, with requests only |
| `web` | `apps/web`: the owner in one window, and every guardian on a phone of their own |
| `landing` | `apps/landing`, with scripts and without |

The extension is tested in `apps/extension/playwright`, because it needs a Chrome with
the extension in it. The iPhone app is walked through in `apps/ios/UITests`.

## Running it

```bash
cp .env.example .env          # EMAIL_PROVIDER=console is what makes the log a mailbox
pnpm docker:dev               # Postgres and Redis
pnpm build
pnpm test:e2e                 # from the root: all of it
pnpm --filter @dopaminita/e2e e2e --project=web -g "wrong PIN"
```

Whatever of the API, the web app and the landing is not running is started from
its build; what is running is used as it is, so this works beside `pnpm dev` if
the API writes to the file that `API_LOG` names:

```bash
pnpm --filter @dopaminita/api start > /tmp/api.log 2>&1
```

`API_URL`, `WEB_URL`, `LANDING_URL` and `API_LOG` point it elsewhere, and
`CHROME_PATH` names a Chrome when Playwright's own is not installed.

Chrome is what it runs in. `E2E_BROWSER=webkit` is Safari's engine, which every
browser on an iPhone has, and a guardian opens the link on the phone they have:

```bash
pnpm --filter @dopaminita/e2e exec playwright install webkit
E2E_BROWSER=webkit pnpm test:e2e --project=web --project=landing
```

`firefox` works the same way. GitHub tries the first two.

## What to know

- **There is no mail server.** A reset token is read from the `verification`
  table (`support/db.ts`). A verification link is stored nowhere, so it is read
  from the API's log (`support/mail.ts`).
- **The database is the one in the root `.env`**, which the API reads too. Were
  it a setting of its own, a test could pass against the wrong one.
- **A request needs an `Origin`.** Better Auth refuses a change that comes with
  cookies and without one. A browser sends it by itself; `newContext()` in
  `support/auth.ts` does it for the rest.
- **The rate limit has its own run**, `pnpm --filter @dopaminita/e2e e2e:ratelimit`:
  it uses up the limit of this address, which every other test shares.
