import { Button } from '@dopaminita/design-system-web';
import { Plus } from '@dopaminita/design-system-web/icons';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { Page } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InviteGuardianDialog } from '@/features/locks/dialogs/invite-guardian';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { GuardianList } from '@/features/locks/sections/guardian-list';
import { RulesNote } from '@/features/locks/sections/rules-note';
import { RulesWindow } from '@/features/locks/sections/rules-window';

export function GuardiansScreen() {
  const { t } = useTranslation();
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  const [isInviting, setInviting] = useState(false);

  return (
    <Page
      title={t('lock.guardians.title')}
      description={t('lock.guardians.description')}
      action={
        <Button
          type="button"
          variant="blue"
          disabled={!lock?.isLoose(now)}
          onClick={() => setInviting(true)}
        >
          <Plus />
          {t('lock.guardians.invite')}
        </Button>
      }
    >
      <RulesWindow />
      <GuardianList />
      <RulesNote text={t('lock.guardians.lockedNote')} />
      {isInviting ? <InviteGuardianDialog onClose={() => setInviting(false)} /> : null}
    </Page>
  );
}
