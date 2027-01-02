import { buttonVariants } from '@dopaminita/design-system-web';
import { NoticePage } from '@dopaminita/frontend-web';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

/** An address that leads nowhere. */
export function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <NoticePage
      mood="wait"
      title={t('public.notFound.title')}
      description={t('public.notFound.body')}
    >
      <Link to="/" className={buttonVariants({ variant: 'blue', size: 'lg' })}>
        {t('public.notFound.home')}
      </Link>
    </NoticePage>
  );
}
