import { Alert, AlertDescription, Button } from '@dopaminita/design-system-web';
import { useErrorMessage } from '@dopaminita/frontend-core/react';
import { useTranslation } from 'react-i18next';
import { useLockWords } from '../hooks/use-lock-words';
import type { HolderView, RequestView } from '../lib/lock-views';
import { pinProblem } from '../lib/pin-problem';
import { requestMessage } from '../lib/request-message';
import { AloneNote } from './alone-note';
import { HolderList } from './holder-list';
import { NudgeButton } from './nudge-button';
import { PinEntry } from './pin-entry';

/** Something that is asked of the server, and how it is going. */
interface Deed {
  readonly isPending: boolean;
  readonly error: Error | null;
}

/** A request that waits for its PIN: who was asked, what they said, and where the PIN goes. */
export function WaitingCard({
  request,
  holders,
  now,
  guardianUrl,
  opening,
  nudging,
  cancelling,
  onTry,
  onOpenAlone,
  onNudge,
  onCancel,
}: {
  request: RequestView;
  /** Everybody who was asked. */
  holders: readonly HolderView[];
  now: Date;
  /** The page where a guardian answers. */
  guardianUrl: (guardianId: string) => string;
  opening: Deed;
  nudging: Deed;
  cancelling: Deed;
  /** Rejects when it was not the PIN. */
  onTry: (pin: string) => Promise<unknown>;
  onOpenAlone: () => void;
  onNudge: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();

  const { answers, aloneAt } = request;
  const pins = answers.filter(({ pinUntil }) => pinUntil !== null && pinUntil > now);
  const namesOf = (given: RequestView['answers']) =>
    holders
      .filter(({ id }) => given.some(({ guardianId }) => guardianId === id))
      .map(({ name }) => name);
  const refusals = namesOf(answers.filter(({ answer }) => answer === 'no'));
  const undecided = holders.map(({ name }) => name).filter((name) => !refusals.includes(name));
  // A PIN that was wrong says so under its boxes, which the last try takes away.
  const wrongPin = pinProblem(opening.error, t);
  const said = (error: Error | null) => error && resolveError(error, t('common.error')).message;
  const problems = new Set([
    wrongPin && pins.length > 0 ? null : (wrongPin ?? said(opening.error)),
    said(nudging.error),
    said(cancelling.error),
  ]);

  return (
    <>
      {pins.length > 0 ? (
        <PinEntry
          names={namesOf(pins)}
          until={new Date(Math.max(...pins.map(({ pinUntil }) => Number(pinUntil))))}
          problem={wrongPin}
          isPending={opening.isPending}
          onTry={onTry}
        />
      ) : (
        <div className="flex flex-col gap-1">
          <h2 className="text-md font-semibold text-ink-900">
            {t('lock.request.waitingTitle', { names: words.any(undecided) })}
          </h2>
          <p className="text-sm leading-normal text-ink-600">
            {refusals.length > 0
              ? t('lock.request.refused', { count: refusals.length, names: words.all(refusals) })
              : t('lock.request.waitingAny', { count: undecided.length })}
          </p>
        </div>
      )}

      <HolderList
        holders={holders}
        answers={answers}
        now={now}
        messageFor={({ id }) => requestMessage(request, guardianUrl(id), t, words)}
      />

      {[...problems].map((problem) =>
        problem ? (
          <Alert key={problem} variant="destructive">
            <AlertDescription>{problem}</AlertDescription>
          </Alert>
        ) : null,
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {pins.length > 0 ? null : (
          <NudgeButton
            nextNudgeAt={request.nextNudgeAt}
            now={now}
            isPending={nudging.isPending}
            onNudge={onNudge}
          />
        )}
        <Button type="button" variant="ghost" disabled={cancelling.isPending} onClick={onCancel}>
          {t('lock.request.cancel')}
        </Button>
      </div>

      {aloneAt && pins.length === 0 ? (
        <AloneNote aloneAt={aloneAt} now={now} isPending={opening.isPending} onOpen={onOpenAlone} />
      ) : null}
    </>
  );
}
