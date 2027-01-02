import { Button, Card } from '@dopaminita/design-system-web';
import { LoadFailed } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { goIn, useGoIn } from '@/features/locks/hooks/use-go-in';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';
import { siteName, siteState } from '@/features/locks/lib/site';
import { AnotherAccount } from '@/features/locks/sections/another-account';
import { Ask } from '@/features/locks/sections/ask';
import { WaitingRequest } from '@/features/locks/sections/waiting-request';
import { LINKS } from '@/lib/nav';

/** What can be done about a site that is asleep: ask for it, type its PIN, or go in once it is awake. */
export function SiteLock({ address }: { address: URL }) {
  const { t } = useTranslation();
  const { lock, now, error, isFetching, isAnothers, refetch } = useOwnLock();
  const site = lock && siteState(lock, address.hostname, now);
  const isAsleep = Boolean(site && site.shut.length > 0);
  const isAwake = Boolean(site && site.blocks.length > 0 && site.shut.length === 0);
  useGoIn(address, isAsleep, isAwake && !isAnothers);

  if (error) {
    return (
      <LoadFailed
        error={error}
        fallback={t('extension.asleep.failed')}
        isRetrying={isFetching}
        onRetry={refetch}
        className="w-full text-left"
      />
    );
  }
  if (!lock || !site) return null;
  if (isAnothers) {
    return (
      <Card size="lg" className="w-full">
        <AnotherAccount />
      </Card>
    );
  }
  if (isAwake) {
    return (
      <Button type="button" variant="blue" size="lg" onClick={() => void goIn(address)}>
        {t('extension.asleep.goIn', { site: siteName(site, address.hostname) })}
      </Button>
    );
  }
  if (!isAsleep) {
    return (
      <Button type="button" variant="secondary" size="lg" onClick={() => void LINKS.app()}>
        {t('extension.nav.openApp')}
      </Button>
    );
  }
  return (
    <Card size="lg" className="w-full text-left">
      {lock.request?.isWaiting ? (
        <WaitingRequest />
      ) : (
        // Anew when the server knows of more than the worker did: all of it has to be asked for.
        <Ask key={site.shut.map(({ id }) => id).join()} things={site.shut} areChosen />
      )}
    </Card>
  );
}
