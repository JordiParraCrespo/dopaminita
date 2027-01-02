import { Card } from '@dopaminita/design-system-web';
import { useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { DoorwayRow } from '@/features/locks/components/doorway-row';
import { useDoorways } from '@/features/locks/hooks/use-doorways';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';
import { LINKS } from '@/lib/nav';
import { askAccess } from '@/runtime/access';

const SHOWN = 2;

/** The ways around the lock that are open in this Chrome. Nothing when there are none. */
export function Doorways() {
  const { t } = useTranslation();
  const words = useLockWords();
  const { lock } = useOwnLock();
  const domains = lock?.isOn ? lock.blocks.flatMap((block) => block.domains) : [];
  const doorways = useDoorways([...new Set(domains)]);

  if (!doorways || domains.length === 0) return null;
  const { noAccess, incognito } = doorways;
  if (noAccess.length === 0 && incognito) return null;
  return (
    <Card>
      <ul className="divide-y divide-border-subtle">
        {noAccess.length > 0 ? (
          <DoorwayRow
            text={t('extension.doorways.noAccess', { sites: words.all(noAccess.slice(0, SHOWN)) })}
            action={t('extension.doorways.allow')}
            onShut={() => void askAccess(noAccess)}
          />
        ) : null}
        {incognito ? null : (
          <DoorwayRow
            text={t('extension.doorways.incognito')}
            action={t('extension.doorways.guard')}
            onShut={() => void LINKS.incognito()}
          />
        )}
      </ul>
    </Card>
  );
}
