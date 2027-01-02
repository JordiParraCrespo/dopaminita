# @dopaminita/ios — Agent Instructions

The iPhone app. [`ARCHITECTURE.md`](./ARCHITECTURE.md) says how an app stays
asleep and the ways around it: read it before changing `Kit/`. What a screen has
to survive is [`.agents/rules/edge-cases.md`](../../.agents/rules/edge-cases.md).

## Where code goes

- Anything that can be decided without an iPhone → `DopaminitaKit`, with a test.
  A view asks it and decides nothing.
- A call to one of Apple's frameworks → `DopaminitaPhone`, behind a protocol of
  the Kit.
- A screen → `App/<Place>/`. What two of them share is in `App/Root/`.
- Copy → `packages/translations/{en,es}/iphone.json`, or the key the web app
  already has. Then `pnpm --filter @dopaminita/translations assemble` and
  `pnpm --filter @dopaminita/ios resources`.
- A target, a permission or a line of an `Info.plist` → `project.yml`. There is
  no project in the repository.

## Patterns agents get wrong

- `copy(isOn ? "a.b" : "a.c")`. The script only finds keys that are written as
  `copy("a.b")`, so each branch has its own.
- Comparing with the phone's clock. Everything about a lock is in the server's
  time: `store.serverTime()`, and `phoneTime` to show it.
- Opening something because an answer is missing. See "The ways around it".
- Writing to `ManagedSettingsStore` what is already there. iOS draws every
  shield again each time.
- Saying that blocking works after a run in the simulator. It has no Screen
  Time: say that it was not seen on an iPhone.
- Editing `Generated/` or `Resources/*.json`. `scripts/resources.mjs` writes
  them.
