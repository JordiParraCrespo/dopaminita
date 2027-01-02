# @dopaminita/frontend-core

The kernel both apps load: what any product needs before it is about anything.
Plain entities, repositories and services over `@dopaminita/api-client`, and the
TanStack Query hooks over them. No DOM and no router, so the extension's
background script runs the same code as a page.

| Import | What is in it |
| --- | --- |
| `@dopaminita/frontend-core` | `DopaminitaApp` and its `TOKENS` (InversifyJS), and the modules: `auth`, `user-settings`, `capabilities`, `analytics`, `core` (errors, storage) |
| `…/react` | the hooks (`useLogin`, `useSessionRestore`, `useUserSettings`, `useErrorMessage`, `useLocale`…), the cache policy, and what the product's hooks are built with: `useEntityQuery`, `withCacheOnSuccess` |
| `…/di` | the container without the rest |
| `…/state` | the signed-in state, as a store |
| `…/validation` | `createZodErrorMap`: a Zod issue as a translated sentence |
| `…/format` | `formatRelativeTime`: "2 hours ago", in the reader's language |

`src/index.ts` and `src/react/index.ts` are the lists. `react` and
`@tanstack/react-query` are optional peers: import `/react` only from React.

```bash
pnpm --filter @dopaminita/frontend-core test
pnpm --filter @dopaminita/frontend-core arch
pnpm --filter @dopaminita/frontend-core build   # the apps import dist/
```
