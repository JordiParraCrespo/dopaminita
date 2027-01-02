# @dopaminita/web — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first, and
> [`ARCHITECTURE.md`](./ARCHITECTURE.md) for this app's layers.

## Where code goes

- A screen: `src/features/<module>/screens/`, mounted by a route under 120 lines.
- A form: `forms/` (props in, `onSubmit` out; never fetches). A dialog: `dialogs/`,
  one per file, owning its mutation.
- What the extension needs too: `@dopaminita/frontend-web`. Logic: `consumer` or `core`.
- `src/lib/` holds `dopaminita.ts`, `auth-client.ts` and `nav.ts`, and nothing else.
- `src/routeTree.gen.ts` is generated; commit it with the route that changed it.

## The guardian's page is somebody else's phone

- It has no account and no session: the secret of the link is the credential, kept
  in an HttpOnly cookie for that guardian's page alone. Never put it in a URL the
  server sees, in a log or in the query cache.
- A PIN is shown once, to the guardian who said yes. It is never stored.
- It is opened from WhatsApp on any phone, so it is the page that has to be light,
  clear and right in both languages.

## Telling somebody that it worked, or did not

- A failure stays on screen, next to what failed: `Alert` or `FieldError`. Never a
  toast, because a faded error cannot be read again.
- A success is a `toast.success()`, or what Dopaminita says in the chat.

## Before pushing

```bash
pnpm --filter @dopaminita/web lint
pnpm --filter @dopaminita/web test
pnpm --filter @dopaminita/web arch
pnpm check:structure
pnpm --filter @dopaminita/web build && pnpm check:bundle
pnpm --filter @dopaminita/e2e e2e:web   # a screen wired to the API has a spec here
```

Placement is [`.agents/rules/frontend-architecture.md`](../../.agents/rules/frontend-architecture.md);
what the markup looks like is [`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md).
