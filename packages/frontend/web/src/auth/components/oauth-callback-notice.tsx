import { Alert, AlertDescription } from '@dopaminita/design-system-web';
import { useTranslation } from 'react-i18next';

/** Nothing waits for an address to be confirmed, so a link too old to do it is no loss. */
const LINK_GONE = { tone: 'guidance', key: 'auth.linkGone' } as const;

/**
 * The failures this deployment's auth config can actually produce, and the
 * sentence each one owes the reader.
 *
 * A social round-trip fails on a redirect the app never sees, so Better Auth
 * reports it the only way a redirect can: by sending the browser to the
 * caller's `errorCallbackURL` with `?error=<code>` appended, and so does the
 * link that confirms an address. Anything but the codes below is a genuine
 * malfunction and falls through to the generic message, because "nothing
 * happened" is the one outcome a person cannot act on.
 */
const NOTICES = {
  /**
   * No account here for that provider identity. `disableImplicitSignUp` in the
   * API refuses to mint one from a sign-in, so this is guidance rather than a
   * failure — and it renders on `/register`, the screen that can act on it.
   */
  signup_disabled: { tone: 'guidance', key: 'auth.oauth.noAccount' },
  /**
   * The address belongs to an account that never verified its email, so the
   * API will not attach a provider to it (`requireLocalEmailVerified`). The
   * way in is the password that account was created with.
   */
  account_not_linked: { tone: 'failure', key: 'auth.oauth.accountNotLinked' },
  TOKEN_EXPIRED: LINK_GONE,
  INVALID_TOKEN: LINK_GONE,
  USER_NOT_FOUND: LINK_GONE,
} as const;

type OAuthErrorCode = keyof typeof NOTICES;

/**
 * Renders the `?error=` Better Auth left behind, or nothing when the
 * screen was reached any other way.
 */
export function OAuthCallbackNotice({ code, className }: { code?: string; className?: string }) {
  const { t } = useTranslation();

  if (!code) return null;

  const notice = code in NOTICES ? NOTICES[code as OAuthErrorCode] : undefined;
  const guidance = notice?.tone === 'guidance';

  return (
    <Alert variant={guidance ? 'default' : 'destructive'} className={className}>
      <AlertDescription>{notice ? t(notice.key) : t('auth.oauth.failed')}</AlertDescription>
    </Alert>
  );
}
