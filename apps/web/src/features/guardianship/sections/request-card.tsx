import { Alert, AlertDescription, Button, Card } from '@dopaminita/design-system-web';
import { KeyRound } from '@dopaminita/design-system-web/icons';
import type { GuardianshipEntity, RequestEntity } from '@dopaminita/frontend-consumer';
import { useGivePin } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage, useLockWords } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Asked } from '@/features/guardianship/components/asked';
import { GivenPinCard } from '@/features/guardianship/components/given-pin';
import { DeclineDialog } from '@/features/guardianship/dialogs/decline';

/** What waits for this guardian: the question, their PIN once they said yes, or the way back from a no. */
export function RequestCard({ page, now }: { page: GuardianshipEntity; now: Date }) {
  const { waiting } = page;
  if (!waiting) return null;

  // One card each, or the next would start with what went wrong with the last.
  return <Waiting key={waiting.id} page={page} waiting={waiting} now={now} />;
}

function Waiting({
  page,
  waiting,
  now,
}: {
  page: GuardianshipEntity;
  waiting: RequestEntity;
  now: Date;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const { guardian, ownerName: owner, guardians } = page;
  const give = useGivePin(guardian.id);
  const [isDeclining, setDeclining] = useState(false);

  const own = waiting.answers.find(({ guardianId }) => guardianId === guardian.id);
  const hasPin = own?.hasPin(now) ?? false;
  // The server keeps no PIN that can be read, so only the page that made it can show it,
  // and only the last one counts: another page of theirs may have made one since.
  const isLast = Boolean(own?.pinUntil && give.data && give.data.expiresAt >= own.pinUntil);
  const shown = hasPin && isLast ? give.data : null;
  const namesWho = (answer: 'yes' | 'no') =>
    guardians
      .filter(({ id }) => id !== guardian.id)
      .filter(({ id }) =>
        waiting.answers.some(
          (it) =>
            it.guardianId === id && it.answer === answer && (answer === 'no' || it.hasPin(now)),
        ),
      )
      .map(({ name }) => name);
  const othersYes = namesWho('yes');
  const othersNo = namesWho('no');

  return (
    <Card size="lg">
      {shown ? (
        <GivenPinCard
          given={shown}
          owner={owner}
          isPending={give.isPending}
          onTakeBack={() => setDeclining(true)}
        />
      ) : (
        <>
          <Asked request={waiting} page={page} now={now} />
          {othersYes.length > 0 || othersNo.length > 0 ? (
            <p className="text-sm leading-normal text-ink-600">
              {[
                othersYes.length > 0 &&
                  t('guardianship.request.otherYes', {
                    count: othersYes.length,
                    names: words.all(othersYes),
                  }),
                othersNo.length > 0 &&
                  t('guardianship.request.otherNo', {
                    count: othersNo.length,
                    names: words.all(othersNo),
                  }),
              ]
                .filter(Boolean)
                .join(' ')}
            </p>
          ) : null}
          {own ? (
            <p className="text-base text-ink-900">
              {t(
                own.answer === 'no'
                  ? 'guardianship.request.youSaidNo'
                  : hasPin
                    ? 'guardianship.pin.elsewhere'
                    : 'guardianship.pin.expired',
              )}
            </p>
          ) : null}
          <div className="flex flex-col gap-2.5">
            <Button
              type="button"
              variant="blue"
              size="lg"
              disabled={give.isPending}
              onClick={() => give.mutate(waiting.id)}
            >
              <KeyRound />
              {t(
                !own
                  ? 'guardianship.request.give'
                  : own.answer === 'no'
                    ? 'guardianship.request.changedMind'
                    : 'guardianship.pin.again',
              )}
            </Button>
            {own?.answer === 'no' ? null : (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => setDeclining(true)}
              >
                {t(own ? 'guardianship.pin.takeBack' : 'guardianship.request.decline')}
              </Button>
            )}
          </div>
        </>
      )}
      {give.error ? (
        <Alert variant="destructive">
          <AlertDescription>{resolveError(give.error, t('common.error')).message}</AlertDescription>
        </Alert>
      ) : null}
      {isDeclining ? (
        <DeclineDialog
          guardianId={guardian.id}
          requestId={waiting.id}
          owner={owner}
          onClose={() => setDeclining(false)}
        />
      ) : null}
    </Card>
  );
}
