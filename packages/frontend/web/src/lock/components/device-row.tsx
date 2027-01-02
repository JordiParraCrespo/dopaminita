import { Badge } from '@dopaminita/design-system-web';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRelativeTime, useLocale } from '../../i18n';
import { RowControl, RowMeta, SectionRow } from '../../layout';
import type { DeviceView } from '../lib/lock-views';
import { DeviceMark } from './device-mark';

const TONE = {
  on: 'active',
  off: 'ended',
  quiet: 'paused',
  gone: 'ended',
} as const satisfies Record<DeviceView['state'], string>;

/** An iPhone or a Chrome that keeps the lock, and whether it still does. */
export function DeviceRow({
  device,
  isOn,
  now,
  children,
}: {
  device: DeviceView;
  /** Whether the guardians hold the keys: before that it has nothing to block. */
  isOn: boolean;
  now: Date;
  /** What can be done about it. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const when = formatRelativeTime(device.lastSeenAt, useLocale(), now);

  return (
    <SectionRow>
      <DeviceMark kind={device.kind} />
      <RowMeta
        name={<span className="block truncate">{device.name}</span>}
        description={when ? t('lock.devices.lastSeen', { when }) : t('lock.devices.seenNow')}
      />
      <RowControl>
        {device.state === 'on' && !isOn ? (
          <Badge variant="neutral">{t('lock.devices.ready')}</Badge>
        ) : (
          <Badge variant={TONE[device.state]}>{t(`lock.devices.states.${device.state}`)}</Badge>
        )}
        {children}
      </RowControl>
    </SectionRow>
  );
}
