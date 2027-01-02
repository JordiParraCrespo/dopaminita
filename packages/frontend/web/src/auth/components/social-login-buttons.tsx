import { Alert, AlertDescription, Button } from '@dopaminita/design-system-web';
import type { SocialAuthIntent } from '@dopaminita/frontend-core';
import {
  useErrorMessage,
  useSocialLogin,
  useSocialProviders,
} from '@dopaminita/frontend-core/react';
import { useTranslation } from 'react-i18next';
import { type Brand, BrandIcon } from '../../services';
import { AuthDivider } from './auth-primitives';

const MARKS: Partial<Record<string, Brand>> = { google: 'google', apple: 'apple' };

/**
 * A button for each provider this deployment has keys for, and nothing when it
 * has none. `intent` tells the two screens apart: only the sign-up one may make
 * an account out of a provider's.
 */
export function SocialLoginButtons({
  disabled,
  intent = 'sign-in',
}: {
  disabled?: boolean;
  intent?: SocialAuthIntent;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const social = useSocialLogin();
  const { available } = useSocialProviders();

  if (available.length === 0) return null;

  return (
    <>
      <AuthDivider label={t('common.or')} />
      {social.error && (
        <Alert variant="destructive" className="mb-3">
          <AlertDescription>
            {resolveError(social.error, t('auth.login.socialFailed')).message}
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3">
        {available.map(({ id, name }) => {
          const brand = MARKS[id];
          return (
            <Button
              key={id}
              variant="secondary"
              size="lg"
              type="button"
              disabled={disabled || social.isPending}
              onClick={() => social.mutate({ provider: id, intent })}
            >
              {brand ? <BrandIcon brand={brand} className="size-4.5" /> : null}
              {t('auth.login.continueWith', { provider: name })}
            </Button>
          );
        })}
      </div>
    </>
  );
}
