# @dopaminita/auth

What the API and the browsers must agree on about Better Auth, said once.

| Export | Entry | Used by |
| --- | --- | --- |
| `userAdditionalFields` | `.` and `./client` | the server's `user.additionalFields` and the client's `inferAdditionalFields` |
| `sharedClientPlugins()` | `./client` | the `createAuthClient` of `apps/web` and `apps/extension` |
| `unwrap()`, `toAuthSession()` | `.` and `./client` | their `IAuthClient` adapters |
| `consumeSessionPreload()` | `./client` | `apps/web`, whose page asks for the session before its script has loaded |

The iPhone app speaks to the same endpoints with a bearer token, and has its own
client in Swift. Everything only the server knows (the database, the hooks, the
emails) is in `apps/api/src/auth/infrastructure/better-auth.config.ts`.

## Two entries, two build modes

- **`@dopaminita/auth`** is compiled, because Nest's `tsc` cannot compile
  TypeScript out of `node_modules`. It exports plain, explicitly typed values.
- **`@dopaminita/auth/client`** ships its TypeScript, on purpose: Better Auth works
  out the types of the client from its plugins, and that does not survive a
  `.d.ts`. Vite compiles it. Do not give it a build step.

```bash
pnpm --filter @dopaminita/auth test
pnpm --filter @dopaminita/auth build
```
