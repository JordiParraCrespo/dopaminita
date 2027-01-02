import { isTwoFactorRequired, useLogin } from '@dopaminita/frontend-core/react';
import { TwoFactorChallenge, useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { SignInForm } from '@/features/auth/forms/sign-in-form';
import { LINKS } from '@/lib/nav';
import { broadcast } from '@/runtime/messaging';

/**
 * Signing in, in whichever page asked. Password and two-factor only; creating
 * an account and resetting a password open the web app, which has the screens
 * for them.
 *
 * Success needs no navigation — the session gate above re-renders on the auth
 * store — only a word to the other open pages and the worker. That word goes
 * in the hook's options, never in `mutate(…, { onSuccess })`: the sign-in flips
 * the auth store before it resolves, the gate unmounts this, and TanStack Query
 * drops a `mutate` callback whose component is gone. Nobody else would ever
 * hear of it.
 */
export function SignIn() {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const signedIn = () => void broadcast('session/changed');
  const login = useLogin({ onSuccess: signedIn });

  if (isTwoFactorRequired(login.error)) {
    return <TwoFactorChallenge onSuccess={signedIn} onCancel={login.reset} />;
  }

  return (
    <>
      <SignInForm
        isPending={login.isPending}
        error={
          login.error
            ? resolveError(login.error, t('auth.login.invalidCredentials')).message
            : undefined
        }
        onForgotPassword={() => void LINKS.forgotPassword()}
        onSubmit={(values) => login.mutate(values)}
      />

      <p className="mt-6 text-center text-sm text-ink-600">
        {t('auth.login.noAccount')}{' '}
        <button
          type="button"
          onClick={() => void LINKS.register()}
          className="font-medium text-accent-blue transition-opacity hover:opacity-80"
        >
          {t('auth.login.signUp')}
        </button>
      </p>
    </>
  );
}
