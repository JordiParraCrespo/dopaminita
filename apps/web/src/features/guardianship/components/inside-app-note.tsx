import { Alert, AlertDescription, AlertTitle, Button } from '@dopaminita/design-system-web';
import { Check, Copy } from '@dopaminita/design-system-web/icons';
import { useCopy } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** The way out of another app, for a link that was opened inside of it. */
export function InsideAppNote() {
  const { t } = useTranslation();
  const { copied, copy } = useCopy();

  return (
    <Alert variant="paused">
      <AlertTitle>{t('guardianship.join.insideTitle')}</AlertTitle>
      <AlertDescription>{t('guardianship.join.insideBody')}</AlertDescription>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="mt-2.5 self-start"
        onClick={() => copy(window.location.href)}
      >
        {copied ? <Check /> : <Copy />}
        {t('lock.guardians.link.copy')}
      </Button>
    </Alert>
  );
}
