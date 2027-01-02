import { useTranslation } from 'react-i18next';
import { SignIn } from '@/features/auth/sections/sign-in';

/** Signing in, where that is all there is to do. */
export function SignInScreen() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-ink-900">{t('extension.signIn.title')}</h1>
        <p className="text-sm leading-normal text-ink-600">{t('extension.signIn.description')}</p>
      </div>
      <div>
        <SignIn />
      </div>
    </div>
  );
}
