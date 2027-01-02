import { useErrorMessage, useVerifyTwoFactor } from '@dopaminita/frontend-core/react';
import { useTranslation } from 'react-i18next';
import { AuthHead } from '../components/auth-head';
import { TwoFactorChallengeForm } from '../forms/two-factor-challenge-form';

/** The code step of a password sign-in: it takes the form's place while a code is owed. */
export function TwoFactorChallenge({
  onSuccess,
  onCancel,
}: {
  /** The session exists: go where the password sign-in would have gone. */
  onSuccess: () => void;
  /** Back to the password step; the screen forgets the attempt. */
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const verify = useVerifyTwoFactor({ onSuccess });

  return (
    <>
      <AuthHead mood="guard" title={t('auth.twoFactor.title')}>
        {t('auth.twoFactor.description')}
      </AuthHead>

      <TwoFactorChallengeForm
        // Until the next page is here: the code is used.
        isPending={verify.isPending || verify.isSuccess}
        error={
          verify.error
            ? resolveError(verify.error, t('auth.twoFactor.invalidCode')).message
            : undefined
        }
        onSubmit={(values) => verify.mutate(values)}
        onCancel={onCancel}
      />
    </>
  );
}
