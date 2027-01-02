import { Alert, AlertDescription, Button } from '@dopaminita/design-system-web';
import { loadAgain, NoticePage } from '@dopaminita/frontend-web';
import { useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';

/** A page that broke, or whose files did not arrive. */
export function NotLoadedScreen() {
  const { t } = useTranslation();
  const [failedTries, setFailedTries] = useState(0);
  const [isAsking, startAsking] = useTransition();
  const tryAgain = () =>
    startAsking(() => loadAgain().catch(() => setFailedTries((tries) => tries + 1)));

  return (
    <NoticePage
      mood="wait"
      title={t('public.notLoaded.title')}
      description={t('public.notLoaded.body')}
    >
      {/* The whole page: some browsers do not ask twice for a file that failed. */}
      <Button type="button" variant="blue" size="lg" disabled={isAsking} onClick={tryAgain}>
        {t('common.retry')}
      </Button>
      {failedTries ? (
        // A new one each time, or a second try would seem to do nothing.
        <Alert key={failedTries} variant="destructive" className="animate-in fade-in duration-300">
          <AlertDescription>{t('errors.unreachable')}</AlertDescription>
        </Alert>
      ) : null}
    </NoticePage>
  );
}
