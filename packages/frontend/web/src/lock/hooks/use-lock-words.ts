import { useTranslation } from 'react-i18next';
import { useLocale } from '../../i18n';
import { type LockWords, lockWords } from '../lib/lock-words';

export function useLockWords(): LockWords {
  const { t } = useTranslation();
  return lockWords(t, useLocale());
}
