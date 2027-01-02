import { buttonVariants } from '@dopaminita/design-system-web';
import { Trash2 } from '@dopaminita/design-system-web/icons';
import type { DeviceEntity } from '@dopaminita/frontend-consumer';
import { useLock } from '@dopaminita/frontend-consumer/react';
import {
  DeviceMark,
  DeviceRow,
  LoadFailed,
  RowControl,
  RowMeta,
  SectionCard,
  SectionRow,
} from '@dopaminita/frontend-web';
import { DEVICE_KINDS } from '@dopaminita/shared/constants/lock';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListSkeleton } from '@/features/locks/components/list-skeleton';
import { RowMenu } from '@/features/locks/components/row-menu';
import { RemoveDeviceDialog } from '@/features/locks/dialogs/remove-device';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { STORE_LINKS } from '@/features/locks/lib/store-links';

/** Where the lock is kept, and how to get it where it is not. */
export function DeviceList() {
  const { t } = useTranslation();
  const { data: lock, error, isPending, isFetching, refetch } = useLock();
  const now = useLockNow(lock);
  const [leaving, setLeaving] = useState<DeviceEntity | null>(null);

  if (isPending) return <ListSkeleton />;
  if (!lock) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  const missing = DEVICE_KINDS.filter((kind) => !lock.devices.some((it) => it.kind === kind));

  return (
    <>
      <SectionCard>
        {lock.devices.map((device) => (
          <DeviceRow key={device.id} device={device} isOn={lock.isOn} now={now}>
            <RowMenu
              label={t('lock.options', { name: device.name })}
              actions={[
                {
                  label: t('lock.devices.remove'),
                  icon: Trash2,
                  isDestructive: true,
                  onChoose: () => setLeaving(device),
                },
              ]}
            />
          </DeviceRow>
        ))}
        {missing.map((kind) => (
          <SectionRow key={kind} className="flex-wrap">
            <DeviceMark kind={kind} />
            <RowMeta
              name={t(`lock.devices.${kind}`)}
              description={t(`lock.devices.${kind}Body`)}
              className="basis-48"
            />
            {STORE_LINKS[kind] ? (
              <RowControl>
                <a
                  href={STORE_LINKS[kind]}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ variant: 'blue', size: 'sm' })}
                >
                  {t(kind === 'iphone' ? 'lock.devices.getIphone' : 'lock.devices.getChrome')}
                </a>
              </RowControl>
            ) : null}
          </SectionRow>
        ))}
      </SectionCard>

      {leaving ? <RemoveDeviceDialog device={leaving} onClose={() => setLeaving(null)} /> : null}
    </>
  );
}
