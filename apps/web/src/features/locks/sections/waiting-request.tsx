import { Alert, AlertDescription, Button, Card } from '@dopaminita/design-system-web';
import {
  useCancelRequest,
  useLock,
  useNudgeGuardians,
  useOpenRequest,
} from '@dopaminita/frontend-consumer/react';
import {
  AloneNote,
  HolderList,
  NudgeButton,
  PinEntry,
  pinProblem,
  useErrorMessage,
  useLockWords,
} from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { requestMessage } from '@/features/locks/lib/messages';

/** A request that waits for its PIN: who was asked, what they said, and where the PIN goes. */
export function WaitingRequest() {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  const open = useOpenRequest();
  const nudge = useNudgeGuardians();
  const cancel = useCancelRequest();

  const request = lock?.request;
  if (!lock || !request?.isWaiting) return null;

  const { id: requestId, answers, aloneAt } = request;
  const pins = request.pins(now);
  const namesOf = (ids: readonly string[]) =>
    lock.holders.filter(({ id }) => ids.includes(id)).map(({ name }) => name);
  const refusals = namesOf(
    answers.filter(({ answer }) => answer === 'no').map(({ guardianId }) => guardianId),
  );
  const undecided = lock.holders.map(({ name }) => name).filter((name) => !refusals.includes(name));
  // A PIN that was wrong says so under its boxes; anything else says it here.
  const wrongPin = pinProblem(open.error, t);
  const failure = [open.error, nudge.error, cancel.error].find(Boolean);

  return (
    <Card size="lg" className="mt-3 w-full max-w-xl">
      {pins.length > 0 ? (
        <PinEntry
          names={namesOf(pins.map(({ guardianId }) => guardianId))}
          until={new Date(Math.max(...pins.map(({ pinUntil }) => Number(pinUntil))))}
          problem={wrongPin}
          isPending={open.isPending}
          onTry={(pin) => open.mutateAsync({ requestId, pin })}
        />
      ) : (
        <div className="flex flex-col gap-1">
          <h2 className="text-md font-semibold text-ink-900">
            {t('lock.request.waitingTitle', { names: words.any(undecided) })}
          </h2>
          <p className="text-sm leading-normal text-ink-600">
            {refusals.length > 0
              ? t('lock.request.refused', {
                  count: refusals.length,
                  names: words.all(refusals),
                })
              : t('lock.request.waitingAny', { count: undecided.length })}
          </p>
        </div>
      )}

      <HolderList
        holders={lock.holders}
        answers={answers}
        now={now}
        messageFor={({ id }) => requestMessage(request, id, t, words)}
      />

      {failure && !(wrongPin && failure === open.error) ? (
        <Alert variant="destructive">
          <AlertDescription>{resolveError(failure, t('common.error')).message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        {pins.length > 0 ? null : (
          <NudgeButton
            nextNudgeAt={request.nextNudgeAt}
            now={now}
            isPending={nudge.isPending}
            onNudge={() => nudge.mutate(requestId)}
          />
        )}
        <Button
          type="button"
          variant="ghost"
          disabled={cancel.isPending}
          onClick={() => cancel.mutate(requestId)}
        >
          {t('lock.request.cancel')}
        </Button>
      </div>

      {aloneAt && pins.length === 0 ? (
        <AloneNote
          aloneAt={aloneAt}
          now={now}
          isPending={open.isPending}
          onOpen={() => open.mutate({ requestId })}
        />
      ) : null}
    </Card>
  );
}
