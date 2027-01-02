import { Button } from '@dopaminita/design-system-web';
import { NoticePage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** A page that broke, or whose files did not arrive. */
export function NotLoadedScreen() {
  const { t } = useTranslation();

  return (
    <NoticePage
      mood="wait"
      title={t('public.notLoaded.title')}
      description={t('public.notLoaded.body')}
    >
      {/* The whole page: some browsers do not ask twice for a file that failed. */}
      <Button type="button" variant="blue" size="lg" onClick={() => window.location.reload()}>
        {t('common.retry')}
      </Button>
    </NoticePage>
  );
}
