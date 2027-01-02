import { Alert, AlertDescription, Button } from '@dopaminita/design-system-web';
import { useEmailNewLink } from '@dopaminita/frontend-consumer/react';
import { LanguageSwitcher, NoticePage, useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/**
 * Somebody's page, in a browser that was never theirs. It says the same whether
 * or not that guardian exists, or left an address.
 */
export function UnknownBrowser({ guardianId }: { guardianId: string }) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const newLink = useEmailNewLink();

  return (
    <>
      <LanguageSwitcher className="fixed top-4 right-4 z-10" />
      <NoticePage
        mood="no"
        title={t('guardianship.unknown.title')}
        description={t(
          newLink.isSuccess ? 'guardianship.unknown.sent' : 'guardianship.unknown.body',
        )}
      >
        {newLink.isSuccess ? null : (
          <Button
            type="button"
            variant="blue"
            size="lg"
            disabled={newLink.isPending}
            onClick={() => newLink.mutate(guardianId)}
          >
            {t('guardianship.unknown.send')}
          </Button>
        )}
        {newLink.error ? (
          <Alert variant="destructive">
            <AlertDescription>
              {resolveError(newLink.error, t('common.error')).message}
            </AlertDescription>
          </Alert>
        ) : null}
        <p className="text-sm text-ink-600">{t('guardianship.unknown.ask')}</p>
      </NoticePage>
    </>
  );
}
