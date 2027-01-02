# The iPhone app

## What is where

| | |
| --- | --- |
| `Kit/Sources/DopaminitaKit` | The product without an iPhone: the lock and its rules, the calls to the API, what has to be shut, the words, what each screen knows. Runs and is tested on Linux. |
| `Kit/Sources/DopaminitaFakes` | A server in memory with the same rules, and scenes with a past. For the tests and for the simulator. |
| `Kit/Sources/DopaminitaPhone` | What only an iPhone has: Screen Time, the Keychain, notifications. |
| `Kit/Sources/DopaminitaLook` | Colours, the plush friends, the tiles. |
| `App` | The screens. |
| `Extensions/ShieldLook` | The page iOS draws over what is asleep. |
| `Extensions/ShieldTap` | The buttons of that page. |
| `Extensions/Watch` | What iOS wakes when something has to close. |
| `Extensions/Widgets` | The widgets, the Live Activity and the button of Control Center. |

`scripts/resources.mjs` writes what it shares with the rest of the repository:
the words, the limits, the services and their marks.

## How an app stays asleep

1. The owner picks it in Apple's own picker. iOS gives a token that only this
   iPhone can read, so **the server never knows which app it is**. It is kept in
   the app group (`Memory.choices`) under the id of the block.
2. `Keeper.look()` asks the API for the lock and keeps what it answers
   (`Memory.snapshot`).
3. `Lock.shieldPlan` turns the lock and the choices into what has to be shut
   right now, and `ScreenTimeEngine` tells iOS.

The same three steps run in the app every few seconds while it is open, in the
background when iOS lets it, and in `Watch`.

## When something closes

iOS watches stretches of fifteen minutes or more, and wakes `Watch` when one
starts. So for everything that is open there is a stretch that **starts when it
has to close** (`ScreenTimeEngine.wake`). `Watch` shuts it with what the phone
already knows, without a network, and only then asks the API.

Every moment is in the server's time: a phone with its clock set back would stay
open for longer.

## The ways around it

| | |
| --- | --- |
| Signing out, no network, a server that is down | Nothing opens. Only an answer from the server changes the lock (`settle`). |
| Signing in with another account | The lock of the first one stays (`LockStore.Phase.another`). |
| Choosing fewer apps | Refused while the guardians hold the keys (`ChoiceProblem.loosens`). |
| Switching Screen Time off | Everything opens, and the guardians are told. Switching it on again is not enough: iOS forgets the apps, and the guardians see the iPhone as off until they are chosen again (`Lock.forgotten`). |
| Choosing another app than the one it says | Nobody can tell, because iOS does not say which one was picked. Once the keys are handed over it takes switching Screen Time off first, which the guardians hear about. |
| Deleting the account | Everything opens, for nobody is left to ask, and the guardians are told. By then the phone is signed out, so it asks the server whether the account is gone (`Server.hasLeft`), and no answer is a no. |
| Deleting the app | It opens everything. "No deleting apps" prevents it, and without it the guardians are told when nothing was heard of the iPhone for two days. |

## What iOS allows

- 50 apps and 50 websites at once. A category counts as none, so the picker
  takes those too.
- An app cannot be opened from its shield before iOS 26.5. There the button
  sends a notification that does.
- The simulator has no Screen Time: `PhoneParts` has an engine there that does
  nothing.

Only a real iPhone proves that something is asleep.
