import { Button, toast } from '@dopaminita/design-system-web';
import { loadAgain, NoticePage } from '@dopaminita/frontend-web';
import { useTransition } from 'react';
import { useTranslation } from 'react-i18next';

/** A page that broke, or whose files did not arrive. */
export function NotLoadedScreen() {
  const { t } = useTranslation();
  const [isAsking, startAsking] = useTransition();
  const tryAgain = () =>
    startAsking(() => loadAgain().catch(() => void toast.error(t('errors.unreachable'))));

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
    </NoticePage>
  );
}
