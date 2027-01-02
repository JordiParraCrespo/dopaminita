# @dopaminita/frontend-consumer

What Dopaminita is about, without a single component: the owner's lock, the
guardian's side of it, and the account. `apps/web` and `apps/extension` both run
it, the extension's background script included.

| Module | What it knows |
| --- | --- |
| `locks` | the owner's side: what is blocked, who holds the key, asking, opening with a PIN, devices, what happened |
| `guardianship` | a guardian's side: an invitation, a yes with its PIN, a no, notifications |
| `profile` | the account: the name, the password, where it is signed in, deleting it |

`@dopaminita/frontend-consumer` exports the modules, `consumerModules` and
`ConsumerApp`; `@dopaminita/frontend-consumer/react` the hooks (`useLock`,
`useAskGuardians`, `useOpenRequest`, `useGuardianship`, `useGivePin`…);
`@dopaminita/frontend-consumer/lock` the lock's entity and nothing else, which is
all a background script may wake up with.

```tsx
const lock = useLock();
const ask = useAskGuardians();
```

```bash
pnpm --filter @dopaminita/frontend-consumer test
pnpm --filter @dopaminita/frontend-consumer arch
pnpm --filter @dopaminita/frontend-consumer build   # the apps import dist/
```
