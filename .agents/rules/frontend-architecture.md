---
paths:
  - "apps/web/**/*"
  - "apps/extension/**/*"
  - "packages/frontend/**/*"
---

# Frontend Architecture Rules

Where a thing goes on the frontend, and what it may import. Dependency-cruiser
(`pnpm arch`) checks the imports, `pnpm check:structure` the names, the shapes and
where a query is subscribed to, Biome effects and memo, its plugins in
`biome-plugins/` query keys, `skipToken` and mutation cache updates, and
`pnpm check:compiler` what the React Compiler leaves uncompiled. The layers and the
cookbooks are in
[`packages/frontend/ARCHITECTURE.md`](../../packages/frontend/ARCHITECTURE.md) and
each app's `ARCHITECTURE.md`; `/scaffold-feature` produces the shape.

Each rule was written after finding the thing it forbids.

## Placement: four questions, in order

| Question | Goes in |
| --- | --- |
| Is it logic (an entity, a repository, a service, a query hook)? | `packages/frontend/consumer`, or `core` if a product about something else would need it too |
| Is it interface or browser glue that both apps draw? | `packages/frontend/web` |
| Is it a primitive that knows no product? | `packages/frontend/design-system/web` |
| Everything else | `apps/<app>/src/features/<module>/<kind>/` |

Logic in the kit and interface in a product package are two things glued together:
the hook goes down, the component sideways.

## A feature is named after a module

`features/<module>/` takes its name from a module of `packages/frontend/core` or
`consumer` (`locks`, `guardianship`, `profile`, `auth`, `user-settings`), or from
the app's short allowlist (`public` in `apps/web`). Never after a screen: every
`settings/` and `home/` costs the next reader a search. If the module does not
exist, add it to the product package first.

## A feature holds kind directories, and nothing else

```
features/<module>/
├── screens/      # what a route mounts; may fetch, may use the router
├── sections/     # a pane, a list, a card group; may fetch
├── dialogs/      # one dialog per file, owns its mutation; may fetch
├── forms/        # React Hook Form over a shared Zod schema; props in, onSubmit out; never fetches
├── components/   # a row, a cell, a hero; props only; never fetches
├── hooks/        # use-*.ts; queries + UI state; the only place an effect lives
├── lib/          # types, mappers, config; no JSX
└── __tests__/
```

- A kind directory holds files, never a sub-directory. A feature that wants one is
  two features.
- No `index.ts` inside a feature. A route imports the screen by its path.
- Filenames are kebab-case with no kind suffix; the directory is the kind.

## Imports flow one way

```
design system ─► kit ─► features ─► routes
shared ─► core ─► consumer ─► apps
```

- `features/<a>` never imports `features/<b>`. What two features need moves to the
  kit when the second consumer appears, never before.
- `forms/` and `components/` never import `@dopaminita/frontend-*/react`,
  `@tanstack/react-query` or `@tanstack/react-router`. The section, dialog or
  screen above them fetches and passes the result down.
- A route file composes: it imports `screens/`, `sections/` and `dialogs/`, reads
  `lib/` for a search schema, and stays under 120 lines.
- The kit is imported by its package name, never by a path into its `src/`, and an
  app never keeps a file the kit ships.

## Render rules

- **Fetch in the component that renders the result, not the one that owns the
  layout.** A query a screen subscribes to only so that one sibling below it can
  render the result belongs to that sibling. Two siblings that share one result are
  a different thing, and say so in a comment.
- **State lives in the lowest component that reads it.** An open menu belongs to the
  row, a draft to the field. A page holds only what two siblings share.
- **Subscribe at the leaf.** `useWatch`, `useController` and `useFormState` take
  `control` and run in the component that shows the value; `select` narrows a query
  to what a row renders.
- **A live input value is never a prop of a component that renders a list.** What a
  reader is typing is the field's state until it settles.
- **A component owns one job, and the job is named by what updates it**: a
  keystroke, an answer, a tick. Split by clock, not by length.
- **One component per file.** Biome's `noNestedComponentDefinitions` is on.
- **An effect synchronises with something outside React, and says what**: a DOM
  listener, a timer, the URL. Never deriving state, resetting on a prop change or
  fetching. It lives in a `hooks/` file with a one-line comment naming the system,
  and Biome forbids `useEffect` anywhere else.
- **The React Compiler is on.** No manual `useMemo`, `useCallback` or `memo` outside
  `hooks/`. It is an optimisation and not the structure, and it gives up silently:
  a ref read during render, a default parameter that is an arrow function or a
  `throw` inside `try` ships unmemoised. `pnpm check:compiler` lists every one.
- **A component whose cost is the point gets a render budget**: a
  `*-render.spec.tsx` runs with the compiler off and counts what an update redraws.
- **A clock is an input, never a read in render, and a list has one.** `Date.now()`
  inside render, a helper's `now = new Date()` default included, is cached by the
  compiler, so an age stops moving. Call `useNow(interval)` once, above the rows,
  and hand `now` to each. A one-second countdown is a leaf of its own.
- **An entity query goes through `useEntityQuery`.** The entities are classes, which
  TanStack Query's structural sharing does not look into, so a plain `useQuery`
  hands every reader a new object per row on every refetch.
- **A generic React hook has one implementation, in `@dopaminita/react-hooks`.** Look
  there before writing a timer or a debounce.

## Routing

`apps/web` routes with TanStack Router, where a file's name decides both its
URL and the layout chain that renders it, so renaming a route file is a URL
change. Before adding, moving or renaming one, read the `/tanstack-routing`
skill (`.agents/skills/tanstack-routing/`): the file-name table and the diff
that proves a restructure kept its URLs.

- **`routeTree.gen.ts` is generated.** Never edit it; commit it regenerated
  with the routes that changed it (`pnpm --filter @dopaminita/web routes`, or any
  build or `dev`, all reading `tsr.config.json`).
- **A guard sits on the narrowest route that owns the decision.** A layout
  route renders chrome; when one layout serves subtrees with different
  answers, the layout carries no guard and each subtree gets a pathless child
  that carries its own (`_auth` → `_public`). Opposite guards stacked on a shared
  parent are a redirect loop.
- **Redirects go through the kit.** `redirectSignedOut` / `redirectSignedIn`
  from `@dopaminita/frontend-web` are a pair (`location.href` into `?redirect=`,
  then back out); any redirect target read from a URL goes through
  `sanitizeRedirect`, or it is an open redirect.
- **`validateSearch` returns the whole search.** A key it does not return is
  gone by the next navigation, so a route that cares about one key spreads the
  rest through. Keep it cheap: it is critical-path code `autoCodeSplitting` does
  not split, and a Zod schema comes from a narrow `@dopaminita/shared` subpath or
  not at all.
- **`to` is a pathname.** A query goes in `search`, never in the `to` string,
  which would 404.
- **A guard is chrome, not authorization.** The API authorizes every request.
- **No route has a `loader`.** Screens read through TanStack Query and
  `defaultPreloadStaleTime: 0` leaves freshness to it, so there is one cache
  and one staleness rule. The first `loader` is an architectural change, made
  on purpose in its own diff.
- **A layout varies by page through route `staticData`**, read once off the
  innermost match with one `useMatches` select; the key's `declare module`
  augmentation sits beside its only reader, not in a shared types file.

## Patterns agents get wrong

- Creating `components/<screen>/` at the app root, or naming a feature after the
  page (`settings`, `home`) instead of the module it renders.
- Putting a query or `useWatch` in the page and threading the value down.
- Forwarding a prop a component never reads, so the thing below it can have it.
- Splitting a file to satisfy a number, and reporting the split as a fix.
- Reaching for `useEffect` to reset a form when a prop changes: React Hook Form's
  `values` option does it.
- Writing a helper a second time instead of promoting the first.
- Renaming a route file without checking the URL it produces.
- Putting two opposite guards on one shared layout route instead of giving each
  subtree a pathless child that carries its own.
