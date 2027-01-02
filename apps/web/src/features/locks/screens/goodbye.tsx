import { Button, buttonVariants } from '@dopaminita/design-system-web';
import { NoticePage } from '@dopaminita/frontend-web';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useGoodbye } from '@/features/locks/hooks/use-goodbye';
import { STORE_LINKS } from '@/features/locks/lib/store-links';

/** What Chrome shows once the extension was removed. It tells the guardians, and offers the way back. */
export function GoodbyeScreen({ token }: { token: string }) {
  const { t } = useTranslation();
  const goodbye = useGoodbye(token);

  return (
    <NoticePage
      mood="no"
      title={t('lock.goodbye.title')}
      description={
        <>
          {t(goodbye.isSuccess ? 'lock.goodbye.body' : 'lock.goodbye.bodyBare')}{' '}
          {t('lock.goodbye.again')}
        </>
      }
    >
      {STORE_LINKS.chrome ? (
        <a href={STORE_LINKS.chrome} className={buttonVariants({ variant: 'blue', size: 'lg' })}>
          {t('lock.goodbye.addAgain')}
        </a>
      ) : null}
      {goodbye.isError ? (
        <Button
          type="button"
          variant="secondary"
          disabled={goodbye.isPending}
          onClick={() => goodbye.mutate(token)}
        >
          {t('common.retry')}
        </Button>
      ) : null}
      <Link to="/home" className={buttonVariants({ variant: 'ghost' })}>
        {t('lock.goodbye.openApp')}
      </Link>
    </NoticePage>
  );
}
