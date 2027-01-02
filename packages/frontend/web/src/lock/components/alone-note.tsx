import { Button } from '@dopaminita/design-system-web';
import { useTranslation } from 'react-i18next';
import { useLockWords } from '../hooks/use-lock-words';

/** The way out when nobody answers: how far it is, and the door once it is there. */
export function AloneNote({
  aloneAt,
  now,
  isPending,
  onOpen,
}: {
  aloneAt: Date;
  now: Date;
  isPending: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const words = useLockWords();

  if (aloneAt > now) {
    return (
      <p className="text-sm leading-normal text-ink-400">
        {t('lock.request.alone', { time: words.wait(Number(aloneAt) - Number(now)) })}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm leading-normal text-ink-900">{t('lock.request.aloneReady')}</p>
      <Button type="button" variant="blue" disabled={isPending} onClick={onOpen}>
        {t('lock.request.aloneButton')}
      </Button>
    </div>
  );
}
