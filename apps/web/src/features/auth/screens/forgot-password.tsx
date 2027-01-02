import { useForgotPassword } from '@dopaminita/frontend-core/react';
import { AuthBackLink, AuthHead, AuthNote, useErrorMessage } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { ForgotPasswordForm } from '@/features/auth/forms/forgot-password-form';

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const { mutate, isPending, error } = useForgotPassword();

  // Held locally rather than read off the mutation so that "try another
  // email" can walk the screen back to the request state without the success
  // flag dragging it forward again.
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo) {
    return (
      <>
        <AuthHead mood="wait" title={t('auth.forgotPassword.successTitle')}>
          <Trans
            i18nKey="auth.forgotPassword.sentMessage"
            values={{ email: sentTo }}
            components={{
              address: <strong className="font-medium text-ink-900" />,
            }}
          />
        </AuthHead>
        <AuthNote>
          <Trans
            i18nKey="auth.forgotPassword.notReceived"
            components={{
              retry: (
                <button
                  type="button"
                  onClick={() => setSentTo(null)}
                  className="font-medium text-accent-blue transition-opacity hover:opacity-80"
                />
              ),
            }}
          />
        </AuthNote>
        <AuthBackLink />
      </>
    );
  }

  return (
    <>
      <AuthHead mood="wait" title={t('auth.forgotPassword.title')}>
        {t('auth.forgotPassword.description')}
      </AuthHead>

      <ForgotPasswordForm
        isPending={isPending}
        error={error ? resolveError(error, t('auth.forgotPassword.error')).message : undefined}
        onSubmit={({ email }) => mutate(email, { onSuccess: () => setSentTo(email) })}
      />

      <AuthBackLink />
    </>
  );
}
