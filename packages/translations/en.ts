import auth from './en/auth.json';
import common from './en/common.json';
import emails from './en/emails.json';
import errors from './en/errors.json';
import extension from './en/extension.json';
import guardianship from './en/guardianship.json';
import language from './en/language.json';
import lock from './en/lock.json';
import nav from './en/nav.json';
import publicCopy from './en/public.json';
import settings from './en/settings.json';
import theme from './en/theme.json';
import toasts from './en/toasts.json';
import validation from './en/validation.json';

/** Merged English catalog — the shape `t('auth.login')` reads. */
const en = {
  common,
  validation,
  errors,
  auth,
  nav,
  extension,
  language,
  public: publicCopy,
  settings,
  theme,
  toasts,
  lock,
  guardianship,
  emails,
} as const;

export default en;
