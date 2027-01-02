import { Alert, AlertDescription, Button } from '@dopaminita/design-system-web';
import type { OpenSpell } from '@dopaminita/frontend-consumer';
import { useCloseRequest } from '@dopaminita/frontend-consumer/react';
import { OpenCountdown, ThingTiles, useErrorMessage, useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';
import { lockChanged } from '@/features/locks/lib/worker';

/** What is open, and until when. */
export function OpenSpells() {
  const { lock, now } = useOwnLock();
  return lock
    ?.openSpells(now)
    .map((spell) => <Spell key={spell.requestId} spell={spell} now={now} />);
}

function Spell({ spell: { requestId, blocks, until }, now }: { spell: OpenSpell; now: Date }) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const close = useCloseRequest({ onSuccess: lockChanged });

  return (
    <div className="flex flex-col gap-3">
      <OpenCountdown
        media={<ThingTiles things={blocks} className="size-11" />}
        title={t(blocks.length > 1 ? 'lock.open.titleMany' : 'lock.open.title', {
          things: words.all(blocks.map(({ name }) => name)),
        })}
        label={t('lock.open.left')}
        until={until}
        now={now}
      >
        <Button
          type="button"
          variant="secondary"
          disabled={close.isPending}
          onClick={() => close.mutate(requestId)}
        >
          {t('lock.open.closeNow')}
        </Button>
      </OpenCountdown>
      {close.error ? (
        <Alert variant="destructive">
          <AlertDescription>
            {resolveError(close.error, t('common.error')).message}
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
