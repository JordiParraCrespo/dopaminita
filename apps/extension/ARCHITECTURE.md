# How the extension keeps a site asleep

Chrome runs the extension as several programs that share no memory: the
service worker, which it stops after thirty idle seconds, and each open page.
The worker does the blocking. The pages show it, and tell the worker when they
changed something.

```
  the API ◄──────────── pages: popup · asleep · options ────────┐
     ▲                          ▲                               │ lock/changed
     │ GET /lock                │ reads                         ▼
     └──── service worker ──► chrome.storage ◄──────── service worker
                │
                ├──► declarativeNetRequest   what Chrome refuses by itself
                ├──► tabs                    what is open already
                └──► alarms                  when to look again
```

## One look

Everything that may have changed the lock ends in `sync()`
(`src/background/sync.ts`): an alarm, a page's message, Chrome starting, a
permission given or taken away. One look at a time, each of them:

1. **Reads the lock**, and decides whether to believe the answer (`settle.ts`).
2. **Keeps it** in `chrome.storage`, with when it was read. Times are the
   server's: a computer whose clock is wrong still shuts on time.
3. **Sets the next alarm** (`pace.ts`): every minute, every half a minute while
   a guardian may answer, and at the moment something that is open has to be
   shut.
4. **Writes Chrome's rules** (`rules.ts`) and **empties the tabs** that are on a
   site that is asleep now (`sweep.ts`).
5. Says what is left to say: the badge, a notification, and to the server that
   this Chrome is here (`pace.ts`, `tell.ts`, `device.ts`).

Chrome applies the rules itself, before any request is made, with the worker
stopped. No page that somebody visits passes through this code.

## The ways around it

| Somebody… | …and |
| --- | --- |
| signs out, or the server is down | the stored lock stays. Silence never opens anything |
| signs in with another account | the first lock stays while its guardians hold the keys |
| keeps a tab open from before | it goes to the asleep page on the next look, and on every one after it if the page asks "leave this site?" |
| goes back, or opens a site that answers from its own cache | no rule sees it. `tabs.onUpdated` does |
| sets the computer's clock back | the time that is left is counted on the server's clock |
| blocks a site of their own, and gives no access to it | Chrome refuses it with its own error page, and the popup says how to get ours |
| takes the access to a known site away | the site is still refused, and the guardians are told that this Chrome is off |
| opens an Incognito window | nothing holds there until they allow it in `chrome://extensions`. The popup and the options ask for it. Once allowed, sites are refused with Chrome's own page |
| deletes their account | everything wakes up, for nobody is left to ask, and the guardians are told. By then every Chrome is signed out, so it asks the server whether the account is gone (`hasLeft`), and no answer is a no |
| uninstalls the extension | Chrome opens the web app's goodbye page, which tells the guardians |
| disables the extension | the server hears nothing more, and tells the guardians after two days |

The asleep page gets the address that was refused after its `#`. Any site can
link to that page, so what is there is only ever an `http(s)` address to go to
after a PIN (`runtime/sites.ts`), and no site can put the page in a frame.

## The session

It is the API's httpOnly cookie, the web app's own. Chrome treats a request to
a host the extension has permission for as same-site, so the cookie is sent,
and the API admits the extension's origin through `EXTENSION_IDS`. No token is
ever in `chrome.storage`.

Every page shares that cookie, but each has concluded something from it. A
sign-in or a sign-out broadcasts `session/changed`, and the other pages ask
again. Two things to keep:

- The broadcast goes in the hook's options (`useLogin({ onSuccess })`), never in
  `mutate(…, { onSuccess })`: signing in unmounts the form, and TanStack Query
  drops that callback with it.
- The session query is reset, not invalidated. Otherwise a page mounts before
  the previous account's cache is dropped, and waits for a query that is gone.

## The layers

```
src/entrypoints/        popup, asleep, options: each composes a page
src/features/<module>/  auth, locks, profile, user-settings
src/background/         the service worker
src/runtime/            the floor: messages, storage, tabs, access, sites
src/lib, src/providers  configuration, and what every page is wrapped in
```

- Only `runtime/` and `background/` call `chrome.*` (`boundaries.spec.ts`).
- The worker has no DOM: it builds on the runtime, the generated API client and
  the product's light entry, `@dopaminita/frontend-consumer/lock`.
- A page never imports the worker. It sends it a message from the table in
  `runtime/protocol.ts`.
- What is stored is declared once in `runtime/items.ts`, with a schema, a
  fallback and one writer. What an older build wrote reads as the fallback.

`pnpm arch` holds the imports, and `manifest.spec.ts` the permissions: Chrome
disables an extension that asks for a new one until each person accepts it,
and a disabled extension blocks nothing.
