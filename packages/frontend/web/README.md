# @dopaminita/frontend-web

What `apps/web` and `apps/extension` both draw, so that a request looks the same
on the page, in the popup and over a blocked tab. It is exported from source:
each app's Vite build compiles it and drops what it does not use.

| Concern | What is in it |
| --- | --- |
| `mascot` | the plush: Dopaminita by mood, and each guardian's |
| `chat` | the conversation: its frame, its times, a guardian's line |
| `lock` | asking, the PIN, waiting, a countdown, who holds the key, devices |
| `services` | the marks of the services that can be blocked |
| `shell` | the signed-in chrome: a rail at the side, tabs on a phone |
| `auth` | signing in, two steps, the guards of a route |
| `layout`, `forms`, `theme`, `i18n`, `platform`, `analytics` | what every screen needs |

```tsx
import { AskForm, GuardianPlush, useLockWords } from '@dopaminita/frontend-web';
```

It draws a lock and never fetches one: the shapes it takes are in
`src/lock/lib/lock-views.ts`, and the entities of `@dopaminita/frontend-consumer`
fit them.

```bash
pnpm --filter @dopaminita/frontend-web test
pnpm --filter @dopaminita/frontend-web arch
pnpm --filter @dopaminita/frontend-web typecheck   # there is no build step
```
