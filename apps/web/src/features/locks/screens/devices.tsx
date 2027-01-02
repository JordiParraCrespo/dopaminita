import { Page } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { DeviceList } from '@/features/locks/sections/device-list';

export function DevicesScreen() {
  const { t } = useTranslation();

  return (
    <Page title={t('lock.devices.title')} description={t('lock.devices.description')}>
      <DeviceList />
    </Page>
  );
}
