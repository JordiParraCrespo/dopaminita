import { toast } from '@dopaminita/design-system-web';
import { useChangeOwnPassword, useMyProfile } from '@dopaminita/frontend-consumer/react';
import { LoadFailed, SectionHead, useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { PaneSkeleton } from '@/features/profile/components/pane-skeleton';
import { PasswordForm, type PasswordFormValues } from '@/features/profile/forms/password-form';
import { TwoFactorRow } from '@/features/profile/sections/two-factor-row';

/** How the owner proves who they are: the password, and a code besides it. */
export function PasswordSection() {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const { data: profile, error, isPending, isFetching, refetch } = useMyProfile();
  const change = useChangeOwnPassword();

  if (isPending) return <PaneSkeleton />;
  if (!profile) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  const onSubmit = async ({ currentPassword, newPassword }: PasswordFormValues) => {
    // The usual reason to change a password is that somebody else may know the
    // old one; leaving their session alive would make this pointless.
    await change.mutateAsync({ currentPassword, newPassword, revokeOtherSessions: true });
    toast.success(t('settings.password.changed'));
  };

  return (
    <>
      <SectionHead
        title={t('settings.sections.password')}
        sub={t(profile.hasPassword ? 'settings.password.description' : 'settings.password.none')}
      />
      <div className="flex flex-col gap-6">
        {profile.hasPassword ? (
          <PasswordForm
            isPending={change.isPending}
            problem={change.error ? resolveError(change.error).message : null}
            onSubmit={onSubmit}
          />
        ) : null}
        <TwoFactorRow isOn={profile.twoFactorEnabled} hasPassword={profile.hasPassword} />
      </div>
    </>
  );
}
