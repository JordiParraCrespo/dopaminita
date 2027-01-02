import { Bubble, Button, Card } from '@dopaminita/design-system-web';
import { KeyRound, Plus } from '@dopaminita/design-system-web/icons';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AddAppDialog } from '@/features/locks/dialogs/add-app';
import { HandOverDialog } from '@/features/locks/dialogs/hand-over';
import { InviteGuardianDialog } from '@/features/locks/dialogs/invite-guardian';
import { AppPicker } from '@/features/locks/sections/app-picker';
import { DeviceList } from '@/features/locks/sections/device-list';
import { GuardianList } from '@/features/locks/sections/guardian-list';
import { SetupHello } from '@/features/locks/sections/setup-hello';

type Opened = 'custom' | 'invite' | 'hand-over';

/**
 * Getting ready, one question at a time: each one shows up once the one before
 * has an answer. Every answer can be changed until the keys are handed over.
 */
export function Setup() {
  const { t } = useTranslation();
  const { data: lock } = useLock();
  const [opened, setOpened] = useState<Opened | null>(null);
  const close = () => setOpened(null);

  if (!lock) return null;
  const custom = lock.blocks.filter(({ service }) => service === 'custom');
  const missing =
    lock.blocks.length === 0
      ? t('lock.setup.missingBlocks')
      : lock.holders.length === 0
        ? t('lock.setup.missingHolder')
        : null;

  return (
    <>
      <SetupHello />
      <Bubble>{t('lock.setup.apps')}</Bubble>
      <Card size="lg" className="my-2 w-full max-w-xl">
        <AppPicker />
        {custom.length > 0 ? (
          <p className="px-1 text-sm text-ink-600">{custom.map(({ name }) => name).join(', ')}</p>
        ) : null}
        <Button type="button" variant="secondary" onClick={() => setOpened('custom')}>
          <Plus />
          {t('lock.apps.custom')}
        </Button>
      </Card>

      {lock.blocks.length > 0 || lock.guardians.length > 0 ? (
        <>
          <Bubble>{t('lock.setup.guardians')}</Bubble>
          <div className="my-2 flex w-full max-w-xl flex-col gap-2.5">
            {lock.guardians.length > 0 ? <GuardianList /> : null}
            <Button
              type="button"
              variant={lock.guardians.length > 0 ? 'secondary' : 'blue'}
              className="self-start"
              onClick={() => setOpened('invite')}
            >
              <Plus />
              {t('lock.guardians.invite')}
            </Button>
          </div>
        </>
      ) : null}

      {lock.guardians.length > 0 ? (
        <>
          <Bubble>{t('lock.setup.devices')}</Bubble>
          <div className="my-2 w-full max-w-xl">
            <DeviceList />
          </div>
          <Bubble>{t('lock.setup.handOver')}</Bubble>
          <div className="my-2 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="blue"
              size="lg"
              disabled={missing !== null}
              onClick={() => setOpened('hand-over')}
            >
              <KeyRound />
              {t('lock.setup.handOverButton')}
            </Button>
            {missing ? <p className="text-sm text-ink-600">{missing}</p> : null}
          </div>
        </>
      ) : null}

      {opened === 'custom' ? <AddAppDialog startsCustom onClose={close} /> : null}
      {opened === 'invite' ? <InviteGuardianDialog onClose={close} /> : null}
      {opened === 'hand-over' ? <HandOverDialog onClose={close} /> : null}
    </>
  );
}
