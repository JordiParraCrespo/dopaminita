import { Alert, AlertDescription, Button, Card } from '@dopaminita/design-system-web';
import type { OpenSpell } from '@dopaminita/frontend-consumer';
import { useCloseRequest } from '@dopaminita/frontend-consumer/react';
import { OpenCountdown, ThingTiles, useErrorMessage, useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** Some apps that are open until a minute that is counted down to, or until they are locked early. */
export function OpenSpellCard({
  spell: { requestId, blocks, until },
  now,
}: {
  spell: OpenSpell;
  now: Date;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const close = useCloseRequest();

  return (
    <Card size="lg" className="mt-3 w-full max-w-xl">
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
    </Card>
  );
}
