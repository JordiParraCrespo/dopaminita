import { Button } from '@dopaminita/design-system-web';
import { Plus } from '@dopaminita/design-system-web/icons';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { Page } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AddAppDialog } from '@/features/locks/dialogs/add-app';
import { AppList } from '@/features/locks/sections/app-list';
import { RulesNote } from '@/features/locks/sections/rules-note';
import { RulesWindow } from '@/features/locks/sections/rules-window';

export function AppsScreen() {
  const { t } = useTranslation();
  const { data: lock } = useLock();
  const [isAdding, setAdding] = useState(false);

  return (
    <Page
      title={t('lock.apps.title')}
      description={t(lock?.isOn === false ? 'lock.apps.descriptionSetup' : 'lock.apps.description')}
      action={
        <Button type="button" variant="blue" onClick={() => setAdding(true)}>
          <Plus />
          {t('lock.apps.add')}
        </Button>
      }
    >
      <RulesWindow />
      <AppList />
      <RulesNote text={t('lock.apps.lockedNote')} />
      {isAdding ? <AddAppDialog onClose={() => setAdding(false)} /> : null}
    </Page>
  );
}
