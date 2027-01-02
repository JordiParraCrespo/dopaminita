import { Button } from '@dopaminita/design-system-web';
import { useAuthState } from '@dopaminita/frontend-core/react';
import { NoticePage, useLockWords } from '@dopaminita/frontend-web';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { goIn } from '@/features/locks/hooks/use-go-in';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';
import { siteName, siteState } from '@/features/locks/lib/site';

/** What a site that is asleep looks like. What can be done about it goes in `children`. */
export function AsleepScreen({ address, children }: { address: URL | null; children: ReactNode }) {
  const { t } = useTranslation();
  const words = useLockWords();
  const { isAuthenticated } = useAuthState();
  const { lock, now, isFree } = useOwnLock();
  const site = address && lock && siteState(lock, address.hostname, now);
  const name = address && siteName(site ?? { blocks: [] }, address.hostname);

  const look = () => {
    if (!address || site?.blocks.length === 0) {
      return {
        mood: 'idle' as const,
        title: t('extension.asleep.unknownTitle'),
        description: t('extension.asleep.unknownBody'),
      };
    }
    if (isFree || site?.shut.length === 0) {
      return {
        mood: 'open' as const,
        title: t('extension.asleep.awakeTitle', { site: name }),
        description: site?.awakeUntil
          ? t('extension.asleep.awakeUntil', { time: words.clock(site.awakeUntil) })
          : t('extension.asleep.awakeBody'),
      };
    }
    return {
      mood: lock?.request?.isWaiting ? ('wait' as const) : ('asleep' as const),
      title: t('extension.asleep.title', { site: name }),
      description: t(isAuthenticated ? 'extension.asleep.body' : 'extension.asleep.signedOut'),
    };
  };
  const page = look();

  return (
    <>
      <title>{page.title}</title>
      <NoticePage {...page}>
        {isFree && address ? (
          <Button type="button" variant="blue" size="lg" onClick={() => void goIn(address)}>
            {t('extension.asleep.goIn', { site: name })}
          </Button>
        ) : (
          children
        )}
      </NoticePage>
    </>
  );
}
