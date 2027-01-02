# apps/web Architecture — routes compose, features contain

A Vite single-page app on TanStack Router. It owns its routes and its features;
every line of domain logic, and every component the extension draws too, lives
below it in a package.

`.dependency-cruiser.cjs`, `scripts/check-frontend-structure.mjs` and
`.agents/rules/frontend-architecture.md` enforce what is described here. When they
disagree, fix the code or update both together. The model of the whole tier is
[`packages/frontend/ARCHITECTURE.md`](../../packages/frontend/ARCHITECTURE.md).

```
  src/routes/                  a URL: what guards it and what it mounts
      │
      ▼
  src/features/<module>/       screens sections dialogs forms components hooks lib
      │
      ├────► @dopaminita/frontend-web        the chat, the plush, asking, the PIN, the chrome
      │            └────► @dopaminita/design-system-web
      │
      └────► @dopaminita/frontend-consumer   locks, guardianship, profile
                   └────► @dopaminita/frontend-core
```

A feature never imports another feature, and a package is imported by its name.

## The routes

| Who | Route | How it is guarded |
| --- | --- | --- |
| somebody signed out | `_auth/_public/*`: `/login`, `/register`, the two password screens | `redirectSignedIn` sends the others to `/home` |
| the owner | `_authenticated/*`: `/home`, `/apps`, `/guardians`, `/devices`, `/settings` | `redirectSignedOut` sends the others to `/login` |
| a guardian | `/g/join`, `/g/<id>` | by no route: the API knows their cookie, and the page says so when it does not |
| anybody | `/goodbye`, `/privacy`, `/terms` | not at all |

Three things are easy to break here:

- **The secret of an invitation is in the fragment**, `/g/join#<token>`, because a
  browser never sends a fragment to a server. Never move it to the path or the
  query, where it would reach logs and the preview a chat app draws.
- **A guardian's copy on the home screen has none of the browser's cookies.**
  The API gives the page a manifest of its own, whose start address carries a
  signed code (`?from=`) that lets that copy in, for thirty days. The code is a
  credential: the page reads the manifest with its cookie, and
  `use-page-manifest.ts` hands it to the browser from memory. The newest Safaris
  would ask for it without the cookie.
- **Chrome opens `/goodbye` when the extension is removed.** That page tells the
  guardians, so it works signed out.

A route holds its `beforeLoad`, its `validateSearch` and a component that mounts a
screen. It stays under 120 lines and never reaches into `forms/`, `components/` or
`hooks/`.

## A feature

| Kind | What goes there | May it fetch? |
| --- | --- | --- |
| `screens/` | what a route mounts | yes |
| `sections/` | a pane, a list, a card of the chat | yes |
| `dialogs/` | one dialog per file, owning its mutation | yes |
| `forms/` | React Hook Form over a shared Zod schema; props in, `onSubmit` out | no |
| `components/` | a row, a bubble, a preview; props only | no |
| `hooks/` | `use-*.ts`; the only home of an effect | yes |
| `lib/` | types, mappers, constants; no JSX | no |

A feature is named after a module of `consumer` or `core`, or is `public`. There is
no `index.ts` and no sub-directory inside a kind.

`locks` is the owner's side and `guardianship` the guardian's. What both draw (who
holds the key, what was asked) comes from the kit's `lock` concern.

## Add a screen

1. Its module exists in `packages/frontend/consumer`, or add it there first.
2. `features/<module>/screens/<screen>.tsx`, and the sections it composes. Each
   section asks for what it draws.
3. A route in `src/routes/` that mounts it, and a row in `src/lib/nav.ts` if it is a
   place the owner goes to.
4. Its words in every language of `packages/translations`.
5. A spec in `e2e/tests/web/`.

`/scaffold-feature` walks through the same steps.

## What is this app's own

`src/lib/` holds settings, never helpers; a fourth file fails `check:structure`.

- `dopaminita.ts` puts the container together with `consumerModules`.
- `auth-client.ts` is the Better Auth client. It says which language the page is in,
  so that an account and its emails start in it, and it takes the answer
  `public/session-preload.js` already asked for.
- `nav.ts` lists the owner's five screens.

`src/providers/query-provider.tsx` keeps the query cache in the browser, without the
lock, the guardian's page or the profile: a lock restored from yesterday would say
open what is shut.
