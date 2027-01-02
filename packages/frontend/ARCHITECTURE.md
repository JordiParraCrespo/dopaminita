# Frontend Architecture

`packages/frontend` is what `apps/web` and `apps/extension` share below their
routes. Logic is written once in a product package, interface once in the kit,
and an app composes both. (`apps/landing` takes only the design system's tokens,
and `apps/ios` is Swift: it shares words, limits and marks through
`apps/ios/scripts/resources.mjs`.)

This document is the source of truth for the tier. Each package's
`.dependency-cruiser.cjs` (built from `packages/tsconfig/depcruise/*.cjs`),
`scripts/check-frontend-structure.mjs` and the rule file
`.agents/rules/frontend-architecture.md` enforce what it describes. When they
disagree, fix the code or update both together.

```
packages/frontend/
├── core/           @dopaminita/frontend-core      the kernel: session, settings, capabilities, analytics, errors, the container
├── consumer/       @dopaminita/frontend-consumer  the product: locks, guardianship, profile
├── api-client/     @dopaminita/api-client         generated from the API's OpenAPI document
├── web/            @dopaminita/frontend-web       the kit: <concern>/{components,dialogs,forms,hooks,lib}/
├── react-hooks/    @dopaminita/react-hooks        hooks with nothing in them but React
└── design-system/  @dopaminita/design-system-web  tokens and primitives
```

## Where a thing goes

| What it is | Goes in |
| --- | --- |
| Logic (an entity, a repository, a service, a query hook) that knows what a lock or a guardian is | `consumer` |
| Logic that any product would have: signing in, settings, errors | `core` |
| A component or browser glue that both apps draw | `web` |
| A primitive: a button, a field, a dialog frame | `design-system/web` |
| A hook with React and nothing else in it | `react-hooks` |
| Everything else | `apps/<app>/src/features/<module>/<kind>/` |

Two places stay empty. **Logic in the kit**, because the extension's background
script runs without a page and takes what it knows from `consumer` alone.
**Interface in a product package**, for the same reason. When something seems to need one of
them it is two things glued together: the hook goes down to `consumer`, the
component sideways to the kit, and the feature composes them.

## Who imports whom

```
   @dopaminita/shared, @dopaminita/api-client
                  │
                  ▼
                core ───────────────┐
                  │                 │
                  ▼                 ▼
              consumer      web (the kit) ◄── design-system/web ◄── react-hooks
                  │                 │
                  └──────► apps ◄───┘
```

- `consumer` imports the kernel, `shared` and `api-client`. Never the kit.
- The kit imports the design system and the kernel. Never `consumer`, never an
  app: it takes a lock or a request as props, in the shapes of
  `web/src/lock/lib/lock-views.ts`.
- An app imports each of them by its package name, never by a path into `src/`.
- Inside a domain package, `modules/` never imports `react/`: the hooks sit on
  top of the domain and read it through the container.

## How an app puts itself together

`lib/dopaminita.ts` is the composition root of each app
(`apps/web/src/lib/dopaminita.ts`, `apps/extension/src/lib/dopaminita.ts`):

```ts
export const app = DopaminitaApp.create({
  apiBaseUrl,
  storage: new LocalStorageService(),
  authClient: webAuthClient,
  modules: consumerModules,
});
```

`DopaminitaApp` binds the kernel, then the modules it is given.
`DopaminitaProvider` puts it in context. A kernel hook reads
`useDopaminitaApp().auth`, a product hook `useConsumerApp().locks`: a wrapper over
the same container, because the kernel does not know the product.

The query cache is kept in the browser between visits. The kernel ships the
policy (`createQueryPersistOptions`, `shouldDehydrateQuery`), and
`CONSUMER_NON_PERSISTED_FEATURES` names what never reaches storage.

## Moving things up

Nothing moves before its second consumer appears, and nothing is written twice.

- **Feature to kit**: the other app needs the component. It moves to the concern
  it belongs to and is exported from that concern's `index.ts`.
  `pnpm check:structure` rejects an app file whose name the kit ships.
- **Kit to design system**: it is a primitive and carries no product or kernel
  knowledge.

## Add a module to the product

`locks` is the reference. For a module `things`:

1. `src/modules/things/thing.entity.ts`: plain classes with readonly fields, as
   the interface needs them.
2. `things.errors.ts`: fallbacks for when the API sent no problem document,
   `as const satisfies Record<string, ErrorDefinition>`, codes
   `THINGS_CLIENT_001…`. Otherwise `toAppError` keeps the server's `code`.
3. `things.repository.ts`: `@injectable()`, calls `@dopaminita/api-client`, maps
   DTOs to entities, each method under `@MapApiError(ThingsErrors.X)`.
4. `things.service.ts`: `@injectable()`, holds the use cases.
5. `things.module.ts` binds both, `index.ts` exports them, and
   `src/modules/index.ts` exports the module.
6. `src/di/tokens.ts` gets the two symbols; `src/di/consumer-app.ts` gets the
   module in `consumerModules` and a `get things()` getter.
7. `src/react/things.queries.ts`: `thingsKeys`, one function per level, each
   derived from the one above, and hooks over `useConsumerApp()`. A query
   missing its input gates on `skipToken`, one that returns entities calls
   `useEntityQuery`, and a mutation's cache update goes through
   `withCacheOnSuccess`. `biome-plugins/` holds these three rules. A flow that
   chains calls is one hook here, not a `useMutation` in a screen.
8. `src/react/index.ts` exports them by name.
9. Data that must never reach storage: `thingsKeys.all[0]` in
   `CONSUMER_NON_PERSISTED_FEATURES`.

Then `features/things/` may exist in an app: `pnpm check:structure` allows a
feature name only once a module carries it.

[`web/ARCHITECTURE.md`](web/ARCHITECTURE.md) has the same for a concern of the
kit.

## What the checkers hold

`pnpm --filter <package> arch` runs dependency-cruiser with one of these:

| Rules for | What they hold |
| --- | --- |
| `frontend-react.cjs` (`react-hooks`) | React and nothing else |
| `frontend-domain.cjs` (`core`, `consumer`) | `modules/` knows no React, the kernel knows no product, nothing knows the DOM, a kit or a router |
| `frontend-kit.cjs` (`web`) | the layers of the concerns, met only at their `index.ts`; no product, no app |
| `frontend-app.cjs` (the apps) | features are islands, routes compose, forms and components never fetch, the kit through its entry |

`pnpm check:structure` checks the shapes an import graph cannot show: the names
of features, kind directories, the length of a route, app files the kit already
ships, a fixed `limit` over an API list, and that every package has its
`README.md`, its `AGENTS.md` and, in this tier, its `ARCHITECTURE.md`.
