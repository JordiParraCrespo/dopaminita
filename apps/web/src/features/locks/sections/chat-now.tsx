import { Bubble, Skeleton } from '@dopaminita/design-system-web';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { LoadFailed } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { OpenApps } from '@/features/locks/sections/open-apps';
import { RulesWindow } from '@/features/locks/sections/rules-window';
import { Setup } from '@/features/locks/sections/setup';
import { WaitingRequest } from '@/features/locks/sections/waiting-request';

/** What is going on right now, under the story of what was. */
export function ChatNow() {
  const { t } = useTranslation();
  const { data: lock, error, isPending, isFetching, refetch } = useLock();

  if (isPending) {
    return (
      <Bubble aria-label={t('common.loading')}>
        <Skeleton className="h-5 w-48" />
      </Bubble>
    );
  }
  if (!lock) {
    return (
      <LoadFailed
        error={error}
        fallback={t('lock.chat.failed')}
        isRetrying={isFetching}
        onRetry={refetch}
      />
    );
  }
  if (!lock.isOn) return <Setup />;
  return (
    <>
      <OpenApps />
      <RulesWindow className="mt-3 max-w-xl" />
      <WaitingRequest />
    </>
  );
}
