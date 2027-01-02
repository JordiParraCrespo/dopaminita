import { webAppUrl } from '@/runtime/env';
import { aboutUrl, openOptions, openUrl, SHORTCUTS_URL } from '@/runtime/tabs';

/**
 * Where the extension can send someone. Each is a function and not a URL: an
 * `<a>` cannot go to chrome://, and a popup that is left closes.
 */
export const LINKS = {
  app: () => openUrl(`${webAppUrl}/home`),
  register: () => openUrl(`${webAppUrl}/register`),
  forgotPassword: () => openUrl(`${webAppUrl}/forgot-password`),
  shortcuts: () => openUrl(SHORTCUTS_URL),
  settings: () => openOptions(),
  incognito: () => openUrl(aboutUrl()),
};

/** The page where a guardian answers, which is on the web and not in here. */
export const guardianPageUrl = (guardianId: string) => `${webAppUrl}/g/${guardianId}`;
