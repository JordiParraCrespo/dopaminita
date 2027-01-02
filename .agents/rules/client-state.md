---
paths:
  - "apps/web/**/*"
  - "apps/extension/**/*"
  - "packages/frontend/**/*"
---

# Client State: Failures, Races and Live Data

The bugs that hide in a client: a failure drawn as an empty screen, a draft
lost to a failed send, a late response putting old data back, a list that
never hears about a change. Which component draws a failure is
`frontend-ui.md`; this file is what the state behind it must do. Prove each
rule with a test that makes the request fail, arrive late or arrive from
elsewhere.

## A failure never looks like an answer

- **A read that fails is never drawn as empty, "not found" or a blank
  table.** It shows the failure with a way to try again. A query has three
  states (pending, error, data), and a screen with an `isError` it never
  draws is the bug.
- **A write that fails keeps what the person typed.** A form or a composer
  clears its input optimistically only if `onError` puts it back, unless the
  person has typed something new since. The error shows beside the input
  with a way to submit again.
- **A send while the device is offline is refused visibly, never dropped.**
  The control knows the connection state and disables or queues, saying
  which.
- **A partial failure is reported, not swallowed.** An action over several rows
  shows which ones failed; an update that failed halfway refreshes what it
  touched.
- **A background write the person never sees (mark read, record a last-seen
  time) is retried on the next chance**, not given up after one failure. A
  retry after a lost response checks whether the first attempt landed before
  failing on a precondition that attempt changed.
- **A value this build does not know is said to be unknown**, never drawn as
  none, off or fine: the API can be newer than an open tab or an installed app.

## A late answer never wins

- **A mutation cancels the reads it is about to replace.** In `onMutate`,
  `queryClient.cancelQueries` on the keys it writes, so a read already in
  flight cannot land after the mutation and put the old value back. A
  mutation that seeds the cache from its answer cancels in `onSuccess`, just
  before `setQueryData`.
- **A dialog closes on its own answer only.** Pass `onSuccess: onClose` to
  `mutate`, not to the mutation hook: the hook's callback also runs after the
  dialog was dismissed, and closes whichever one was opened since.
- **A save applies only if it is still the latest.** Two saves of the same
  thing (a reorder, then another reorder; a toggle flipped twice) can answer
  out of order; keep a sequence or compare with the snapshot the save started
  from, and drop the stale answer. An edit dialog compares the person's edits
  with the snapshot it opened on, not with what has loaded since, and sends
  only what the person changed: a field they did not touch may be newer than
  the form.
- **A refetch never changes what the person is acting on.** The target of a
  pending confirm (remove this guardian) is held by id from the moment it was
  shown, not re-read from the list position.
- **An optimistic id swapped for the stored one keeps the item's UI state**
  (animation, selection, focus): key it by a client id that survives the swap.

## Data other people change arrives without a reload

- **A list another person or device can change says how it hears about the
  change**: a refetch on focus, on reconnect or on an interval. The lock polls
  (`lockPollInterval`), because its other side moves on somebody else's phone. A screen that reads once
  and never refreshes is stale for as long as it is open; a mutation
  invalidates every query key that shows what it changed, not only the one
  on screen.
- **Every request has an end.** A query asks again only once its last request
  is over, and a phone can leave one without an answer for good. The API client
  gives up after `PATIENCE`; whatever does not go through it does the same.
- **What failed says so until there is an answer.** A query forgets its error
  each time it asks again, and the message would blink. `useEntityQuery` keeps
  it; a read that is no entity query goes through `useSteadyError`.
- **State kept per device in `localStorage` listens to the `storage` event**,
  so every open tab agrees.

## Layout holds at every width, and every control has focus

- **Check each screen at 390, 500 and 900 pixels wide** as well as the
  desktop width: long text (a name, an email, a translated label) truncates
  or wraps instead of overlapping the next column, and nothing sits behind a
  mobile tab bar or outside the safe area.
- **A component that removes the outline draws its own `focus-visible`
  ring**, and so does every button built on it.
