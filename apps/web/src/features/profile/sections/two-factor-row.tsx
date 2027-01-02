import { Badge, Button, Switch } from '@dopaminita/design-system-web';
import { ShieldCheck } from '@dopaminita/design-system-web/icons';
import { RowControl, RowMedia, RowMeta, SectionCard, SectionRow } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DisableTwoFactorDialog } from '@/features/profile/dialogs/disable-two-factor';
import { EnableTwoFactorDialog } from '@/features/profile/dialogs/enable-two-factor';
import { RegenerateBackupCodesDialog } from '@/features/profile/dialogs/regenerate-backup-codes';

type TwoFactorDialog = 'enable' | 'disable' | 'backup-codes';

/**
 * A code besides the password. It guards password sign-in only: an account made
 * with Google has none to type here and nothing for a code to protect, so the
 * switch stays off and the row says why.
 */
export function TwoFactorRow({ isOn, hasPassword }: { isOn: boolean; hasPassword: boolean }) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<TwoFactorDialog | null>(null);
  const close = () => setDialog(null);
  const isIdle = !hasPassword && !isOn;

  return (
    <>
      <SectionCard>
        <SectionRow className="flex-wrap">
          <RowMedia>
            <ShieldCheck className="text-ink-600" />
          </RowMedia>
          <RowMeta
            name={t('settings.twoFactor.title')}
            description={t(
              isIdle ? 'settings.twoFactor.needsPassword' : 'settings.twoFactor.description',
            )}
            className="basis-40"
          />
          <RowControl>
            {isOn ? <Badge variant="active">{t('settings.twoFactor.on')}</Badge> : null}
            {/* It opens the dialog that does the work rather than flipping
                anything itself: both ways ask for the password, and turning it
                on needs the app scanned first. */}
            <Switch
              checked={isOn}
              disabled={isIdle}
              onCheckedChange={() => setDialog(isOn ? 'disable' : 'enable')}
              aria-label={t('settings.twoFactor.title')}
            />
          </RowControl>
        </SectionRow>
        {isOn ? (
          <SectionRow>
            <Button type="button" variant="ghost" onClick={() => setDialog('backup-codes')}>
              {t('settings.twoFactor.regenerate')}
            </Button>
          </SectionRow>
        ) : null}
      </SectionCard>

      {dialog === 'enable' ? <EnableTwoFactorDialog onClose={close} /> : null}
      {dialog === 'disable' ? <DisableTwoFactorDialog onClose={close} /> : null}
      {dialog === 'backup-codes' ? <RegenerateBackupCodesDialog onClose={close} /> : null}
    </>
  );
}
