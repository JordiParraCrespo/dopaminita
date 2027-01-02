import type { GuardianLocale } from '@dopaminita/shared/constants/lock';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/** Shows the page in the language this guardian chose, whatever their browser is in. */
export function useGuardianLanguage(locale: GuardianLocale | undefined) {
  const { i18n } = useTranslation();

  // i18next is outside React: the guardian's choice arrives with their page.
  useEffect(() => {
    if (locale && i18n.resolvedLanguage !== locale) void i18n.changeLanguage(locale);
  }, [i18n, locale]);
}
