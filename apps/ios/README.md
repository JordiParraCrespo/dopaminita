# @dopaminita/ios

The iPhone app: SwiftUI with Liquid Glass, for iOS 26 and later. Screen Time
puts the apps to sleep, and only a guardian's PIN wakes them up.

## Run it

You need Xcode 27 and XcodeGen (`brew install xcodegen`).

```bash
pnpm --filter @dopaminita/ios project   # writes Dopaminita.xcodeproj
open apps/ios/Dopaminita.xcodeproj
```

**In the simulator** nothing can be blocked: it has no Screen Time. Everything
else works. To see it without a server, switch on `DEMO` in the scheme (Run,
Arguments): its value names a made-up lock, such as `guarding`, `pin` or
`setup`. The PIN is always 4271.

**On an iPhone** it blocks for real. In the root `.env`:

- `IOS_TEAM_ID`: your team, from developer.apple.com/account.
- `IOS_BUNDLE_ID`: a name of your own, if somebody has this one.
- `IOS_API_URL` and `IOS_WEB_URL`: what it talks to. `localhost` is the iPhone
  itself, so give it an address it can reach.

Run `project` again after changing them.

Without a server, `pnpm dev` on the Mac is enough for every phone in the same
network. In `.env`, give these five the name the Mac has there, such as
`http://my-mac.local:3000` (System Settings, General, Sharing): `FRONTEND_URL`,
`IOS_API_URL`, `IOS_WEB_URL`, `EXTENSION_PUBLIC_API_URL` and
`EXTENSION_PUBLIC_WEB_URL`. Browsers only give notifications to `https`, so a
guardian keeps their page open to see what is asked.

Apple lets any paid team try Family Controls on its own iPhones. Selling the app
needs its permission, for the app and for each of `ShieldLook`, `ShieldTap` and
`Watch`:
[ask for it](https://developer.apple.com/contact/request/family-controls-distribution).

## Check it

```bash
pnpm --filter @dopaminita/ios test       # the words and the pictures are up to date
pnpm --filter @dopaminita/ios test:kit   # everything that needs no iPhone
```

`test:kit` also runs on Linux, in the image `swift:6.2`. With
`DOPAMINITA_API_URL=http://localhost:3001` it goes through the whole product
against a real API, as CI does. The walk through the screens is the scheme's test, and CI
keeps its pictures.

[`ARCHITECTURE.md`](./ARCHITECTURE.md) says how it is built.
