# Put it on a server

Everything runs in Docker on one server: the app and its API at one address, the
landing page at another, and the Postgres and Redis behind them. A Cloudflare
tunnel lets the visitors in, so no port has to be open.

You need a server with Docker (Compose 2.24 or newer) and git, and a domain that
is on Cloudflare. Running, it all takes about 250 MB of memory. Here the domain
is `example.com`, and the app goes at `app.example.com`.

## 1. Fill in the settings

```bash
git clone <this repository> dopaminita && cd dopaminita
cp .env.example .env && chmod 600 .env
```

`.env.example` explains every setting. These are the ones a server needs:

| Setting | What to give it |
| --- | --- |
| `NODE_ENV` | `production` |
| `FRONTEND_URL`, `BETTER_AUTH_URL` | `https://app.example.com`, both |
| `VITE_LANDING_URL` | `https://example.com` |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `DB_PASSWORD` | `openssl rand -base64 24` |
| `TRUST_PROXY` | `2` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `docker run --rm node:26-alpine npx --yes web-push generate-vapid-keys` |
| `VAPID_SUBJECT`, `VITE_CONTACT_EMAIL` | An address you read: `mailto:you@example.com` in the first, without `mailto:` in the second |
| `EMAIL_PROVIDER`, `EMAIL_FROM` and the keys of that provider | `resend` or `nodemailer`, and who the emails are from: `"Dopaminita <hello@example.com>"`. Without a provider nobody can get a new password, and a guardian who does not allow notifications hears of nothing |
| `EXTENSION_IDS` | Empty, until the extension is in the Chrome Web Store |
| `CLOUDFLARE_TUNNEL_TOKEN` | From the next step |

Keep a copy of `.env` somewhere safe. With another `BETTER_AUTH_SECRET`,
everybody has to sign in again and no authenticator app works any more. With
another `VAPID_*` pair, every guardian has to allow notifications again.

## 2. Make the tunnel

In the Cloudflare dashboard, under **Networking > Tunnels**, choose **Create
Tunnel** and give it a name. It shows a command to run on the server. Do not run
it, since the tunnel comes with the rest: copy the long token at its end into
`CLOUDFLARE_TUNNEL_TOKEN`.

Then open the tunnel and, under **Routes**, choose **Add route > Published
application** twice:

| Hostname | Service URL |
| --- | --- |
| `app.example.com` | `http://web:3000` |
| `example.com` | `http://landing:3004` |

Switch on **Always Use HTTPS** for the domain (**SSL/TLS > Edge Certificates**).
Nobody can sign in over plain HTTP.

If something on the server already ends TLS, skip the tunnel and leave out
`--profile tunnel` below. Send the two names to `127.0.0.1:3000` and
`127.0.0.1:3004`, or to the `WEB_PORT` and `LANDING_PORT` you give them.

## 3. Start it

```bash
docker compose --env-file .env -f docker/docker-compose.prod.yml --profile tunnel up -d --build --wait
```

Open `https://app.example.com`, make your account and invite a guardian.

- **The iPhone app:** set `IOS_API_URL` and `IOS_WEB_URL` to
  `https://app.example.com` on the Mac that builds it
  ([`apps/ios`](../apps/ios/README.md)).
- **The Chrome extension:** [`apps/extension`](../apps/extension/README.md) says
  how it gets to the Web Store. After that, its id goes in `EXTENSION_IDS` and
  its address in `VITE_CHROME_EXTENSION_URL`.

After any change to `.env`, run the same command again: some settings are
written into the pages when they are built.

Whoever gets into this server can open the lock, since the database is there. If
the lock is for you, its password is one more key to give to a guardian.

## Update it

```bash
git pull
docker compose --env-file .env -f docker/docker-compose.prod.yml --profile tunnel up -d --build --wait
```

The API brings the database up to date before it answers.

## Back it up

Everything worth keeping is in the database.

```bash
docker compose --env-file .env -f docker/docker-compose.prod.yml exec -T postgres \
  pg_dump -U dopaminita -Fc dopaminita > dopaminita-$(date +%F).dump
```

To go back to one of them, even one from an older version:

```bash
docker compose --env-file .env -f docker/docker-compose.prod.yml stop api
docker compose --env-file .env -f docker/docker-compose.prod.yml exec -T postgres \
  pg_restore -U dopaminita -d postgres --create --clean --if-exists --exit-on-error < dopaminita-2027-01-31.dump
docker compose --env-file .env -f docker/docker-compose.prod.yml start api
```

What the database holds now is replaced, so save that first. The API has to be
away meanwhile, or nothing happens, and it brings an older database up to date
when it starts.

## When something is wrong

```bash
docker compose --env-file .env -f docker/docker-compose.prod.yml ps
docker compose --env-file .env -f docker/docker-compose.prod.yml logs api --tail 100
```

An error in the app carries a number to quote, and the same number is in the log
of the API. `https://app.example.com/api/v1/ready` says whether the API reaches
Postgres and Redis.
