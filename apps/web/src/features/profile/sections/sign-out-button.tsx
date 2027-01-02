import { Button } from '@dopaminita/design-system-web';
import { LogOut } from '@dopaminita/design-system-web/icons';
import { useTranslation } from 'react-i18next';
import { useSignOut } from '@/features/profile/hooks/use-sign-out';

export function SignOutButton() {
  const { t } = useTranslation();
  const { signOut, isPending } = useSignOut();

  return (
    <Button type="button" variant="ghost" disabled={isPending} onClick={signOut}>
      <LogOut />
      {t('settings.signOut')}
    </Button>
  );
}
