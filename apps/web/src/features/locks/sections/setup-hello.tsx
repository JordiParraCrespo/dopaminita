import { Bubble } from '@dopaminita/design-system-web';
import { useMyProfile } from '@dopaminita/frontend-consumer/react';
import { useTranslation } from 'react-i18next';

export function SetupHello() {
  const { t } = useTranslation();
  const { data: profile } = useMyProfile();
  const name = profile?.firstName;

  return <Bubble>{name ? t('lock.setup.hello', { name }) : t('lock.setup.helloBare')}</Bubble>;
}
