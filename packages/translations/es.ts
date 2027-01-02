import auth from './es/auth.json';
import common from './es/common.json';
import emails from './es/emails.json';
import errors from './es/errors.json';
import extension from './es/extension.json';
import guardianship from './es/guardianship.json';
import language from './es/language.json';
import lock from './es/lock.json';
import nav from './es/nav.json';
import publicCopy from './es/public.json';
import settings from './es/settings.json';
import theme from './es/theme.json';
import toasts from './es/toasts.json';
import validation from './es/validation.json';

const es = {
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

export default es;
