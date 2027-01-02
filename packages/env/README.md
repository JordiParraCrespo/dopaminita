# @dopaminita/env

Loader for the monorepo's single root `.env`. There is **one `.env`, at the
root of the repo**, and the root `.env.example` is its documentation — never
add a per-package `.env`.

## What it does

`loadEnv()`:

1. Locates the workspace root by walking up from `cwd` until it finds a
   `pnpm-workspace.yaml` (or a `package.json` declaring `workspaces`).
2. Reads `<root>/.env`, then `<root>/.env.local` on top of it (`.env.local`
   wins between the files — note that `vercel env pull` writes `.env.local`).
3. Writes the merged values into `process.env`, **never overwriting a value
   that is already set** — real environment variables always win, which is what
   makes the same loader correct in CI and in production containers.

Outside any workspace, as in a container, it does nothing.

## Usage

Side-effect import, as the first import of an entrypoint (the `dotenv/config`
replacement):

```ts
import "@dopaminita/env/load";
```

Or explicitly:

```ts
import { loadEnv } from "@dopaminita/env";

const { root, loaded, applied } = loadEnv();
```

## Who uses it

Every entrypoint of `apps/api` (`main.ts`, the TypeORM CLI, `generate-openapi.ts`)
loads it first. The Vite apps and the landing do not need it: their `envDir` is the
root of the repository.
