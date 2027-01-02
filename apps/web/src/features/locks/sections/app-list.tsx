import { Globe, Trash2 } from '@dopaminita/design-system-web/icons';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { LoadFailed, SectionCard, ThingRow } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListSkeleton } from '@/features/locks/components/list-skeleton';
import { RowMenu } from '@/features/locks/components/row-menu';
import { EditAppDialog } from '@/features/locks/dialogs/edit-app';
import { RemoveAppDialog } from '@/features/locks/dialogs/remove-app';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';

/** Everything that is blocked. The menu offers only what the lock lets the owner do. */
export function AppList() {
  const { t } = useTranslation();
  const { data: lock, error, isPending, isFetching, refetch } = useLock();
  const now = useLockNow(lock);
  const [chosen, setChosen] = useState<{ id: string; to: 'edit' | 'remove' } | null>(null);

  if (isPending) return <ListSkeleton />;
  if (!lock) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  const block = lock.blocks.find(({ id }) => id === chosen?.id);
  const close = () => setChosen(null);

  return (
    <>
      <SectionCard>
        {lock.blocks.length === 0 ? (
          <p className="px-5 py-10 text-center text-base text-ink-600">{t('lock.apps.empty')}</p>
        ) : null}
        {lock.blocks.map((it) => (
          <ThingRow
            key={it.id}
            thing={it}
            isOn={lock.isOn}
            hasIphone={lock.devices.some(({ kind }) => kind === 'iphone')}
            now={now}
          >
            <RowMenu
              label={t('lock.options', { name: it.name })}
              actions={[
                {
                  label: t('lock.apps.edit'),
                  icon: Globe,
                  onChoose: () => setChosen({ id: it.id, to: 'edit' }),
                },
                {
                  label: t('lock.apps.remove'),
                  icon: Trash2,
                  isDestructive: true,
                  isDisabled: !lock.isLoose(now),
                  onChoose: () => setChosen({ id: it.id, to: 'remove' }),
                },
              ]}
            />
          </ThingRow>
        ))}
      </SectionCard>

      {block && chosen?.to === 'edit' ? <EditAppDialog block={block} onClose={close} /> : null}
      {block && chosen?.to === 'remove' ? <RemoveAppDialog block={block} onClose={close} /> : null}
    </>
  );
}
