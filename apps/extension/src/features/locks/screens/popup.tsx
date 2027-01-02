import { Button } from '@dopaminita/design-system-web';
import { LoadFailed } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { AskButton } from '@/features/locks/components/ask-button';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';
import { AnotherAccount } from '@/features/locks/sections/another-account';
import { Ask } from '@/features/locks/sections/ask';
import { OpenSpells } from '@/features/locks/sections/open-spells';
import { WaitingRequest } from '@/features/locks/sections/waiting-request';
import { LINKS } from '@/lib/nav';

/** The lock at a glance: what is open, what was asked for, or asking for something. */
export function PopupScreen() {
  const { t } = useTranslation();
  const { lock, now, error, isFetching, isAnothers, refetch } = useOwnLock();

  if (error) {
    return (
      <LoadFailed
        error={error}
        fallback={t('extension.asleep.failed')}
        isRetrying={isFetching}
        onRetry={refetch}
      />
    );
  }
  if (!lock) return null;
  if (isAnothers) return <AnotherAccount />;
  if (!lock.isOn) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-base leading-normal text-ink-600">{t('extension.popup.setup')}</p>
        <Button type="button" variant="blue" size="lg" onClick={() => void LINKS.app()}>
          {t('extension.popup.setupButton')}
        </Button>
      </div>
    );
  }

  const locked = lock.blocks.filter((block) => !block.isOpen(now));
  const ask = locked.length > 0 ? <Ask things={locked} /> : null;
  const isSomethingOpen = locked.length < lock.blocks.length;
  return (
    <>
      <OpenSpells />
      {lock.request?.isWaiting ? (
        <WaitingRequest />
      ) : ask && isSomethingOpen ? (
        <AskButton>{ask}</AskButton>
      ) : (
        ask
      )}
    </>
  );
}
