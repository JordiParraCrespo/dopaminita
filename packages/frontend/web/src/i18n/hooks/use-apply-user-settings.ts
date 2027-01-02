import { useUserSettings } from '@dopaminita/frontend-core/react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { readStoredTheme, useTheme } from '../../theme';
import { LOCALE_STORAGE_KEY } from '../lib/i18n';

/**
 * Makes the saved preferences this device's defaults: once per visit, and only
 * where the device has not chosen for itself. A laptop set to dark stays dark
 * whatever the phone saved.
 */
export function useApplyUserSettings(): void {
  const { i18n } = useTranslation();
  const { setTheme } = useTheme();
  const settings = useUserSettings();
  const applied = useRef(false);

  // i18next and the theme's storage live outside React, and the answer is late.
  useEffect(() => {
    if (applied.current || !settings.data) return;
    applied.current = true;

    const { theme, locale } = settings.data;
    if (theme !== 'system' && !readStoredTheme()) setTheme(theme);

    let storedLocale: string | null = null;
    try {
      storedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      // No storage: the detector already fell back to the browser's language.
    }
    if (!storedLocale && i18n.resolvedLanguage !== locale) void i18n.changeLanguage(locale);
  }, [settings.data, setTheme, i18n]);
}
