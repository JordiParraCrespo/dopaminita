# @dopaminita/extension — Agent Instructions

The Manifest V3 Chrome extension. [`ARCHITECTURE.md`](./ARCHITECTURE.md) says
how a site falls asleep and the ways around it: read it before changing
`src/background/`. Placement is
[`.agents/rules/frontend-architecture.md`](../../.agents/rules/frontend-architecture.md)
and what the markup looks like is
[`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md).

## Where code goes

- A call to `chrome.*` → a function in `src/runtime/`, or the worker.
- A message → a row in `src/runtime/protocol.ts`, then a handler where it is
  answered.
- Something to keep → an item in `src/runtime/items.ts`, with its one writer
  named.
- A page's piece → `src/features/<module>/<kind>/`. What the web app shows too
  is in the kit, `@dopaminita/frontend-web`.
- Copy → `packages/translations/{en,es}/extension.json`. What Chrome itself
  shows is its `chrome` part.
- There is no `manifest.json` to edit: it is `manifest.config.ts`.

## Patterns agents get wrong

- Opening something because an answer is missing. No session, no network and
  another account all leave the sites asleep (`settle.ts`).
- Keeping state in a variable of the worker. Chrome stops it after thirty idle
  seconds, and nothing says so.
- Adding a listener in the worker after an `await` or inside a callback. The
  event that woke it only reaches listeners added in its first turn.
- Asking for access (`askAccess`) after an `await` in a click. Chrome asks the
  person only while the click lasts.
- Writing the rules again when they are the same. Each time empties Chrome's
  memory cache, and this runs every minute.
- Adding a permission. Chrome disables the extension until each person accepts
  it, and a disabled extension blocks nothing.
- Broadcasting what a sign-in owes from `mutate(…, { onSuccess })`. It goes in
  the hook's options.
- An inline `<script>` in a page. The manifest forbids it: put it in `public/`.
