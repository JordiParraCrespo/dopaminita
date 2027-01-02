# @dopaminita/frontend-web — concerns, in layers

The top level of the kit is **concerns**, not kinds: `src/<concern>/<kind>/`,
where the kinds are the ones a feature has (`components/`, `sections/`,
`dialogs/`, `forms/`, `hooks/`, `lib/`). Everything a subject needs sits in one
directory.

| Layer | Concerns | May import |
| --- | --- | --- |
| leaf | `platform`, `theme`, `analytics`, `forms`, `mascot`, `services` | the design system and the kernel; no other concern |
| middle | `i18n`, `chat`, `layout` | leaves |
| top | `lock`, `shell`, `auth` | anything below |

The lists are in [`.dependency-cruiser.cjs`](.dependency-cruiser.cjs), and
`pnpm --filter @dopaminita/frontend-web arch` holds them. Without the layers
`shell` and `lock` become what every file depends on, and nothing can be tested
without mounting an app.

## Concerns meet at their index

`src/<concern>/index.ts` names each thing it makes public. Another concern
imports `'../../i18n'` and never `'../../i18n/hooks/use-apply-user-settings'`; an
app imports `@dopaminita/frontend-web` and never a path into `src/`.

## The kit knows no product

`lock` draws a request without knowing where it came from. It takes the shapes of
`lock/lib/lock-views.ts` (`RequestView`, `HolderView`, `BlockView`…), which the
entities of `@dopaminita/frontend-consumer` fit, so the popup, the dashboard and a
guardian's page can each fetch in their own way.

## How an app uses the chrome

- **Signed in.** The `_authenticated` route guards with `redirectSignedOut` and
  mounts `AppShell` with the app's own `nav` (`lib/nav.ts`). The kit holds no list
  of routes: the URLs belong to each app.
- **Signed out.** The `_auth` route mounts `AuthLayout` around its `Outlet`. The
  guard is not the layout's: each child carries its own `beforeLoad`
  (`redirectSignedIn`), because one layout can serve routes that want opposite
  answers.

The two guards are a pair: `redirectSignedOut` sends a reader to `/login` with
where they were going, `redirectSignedIn` takes them back there.

## Language and theme

`i18n` is configured when it is imported, which is why `src/i18n/lib/i18n.ts` is
the one file in `sideEffects`. What the browser speaks is a guess and is not
stored; a choice is. `useApplyUserSettings` applies what the account saved, which
wins over both.

## Add a concern

1. `src/<concern>/` with only the kind directories it needs, and no directory
   inside those.
2. `src/<concern>/index.ts`, naming each export, and `export * from './<concern>'`
   in `src/index.ts`.
3. Its name in `leaves`, `middle` or `top`.
4. `pnpm --filter @dopaminita/frontend-web arch typecheck test`.

Logic with no browser in it is not a concern: it goes to
`@dopaminita/frontend-core`, or to the product.
