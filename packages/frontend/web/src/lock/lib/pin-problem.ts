import { AppError } from '@dopaminita/frontend-core';
import type { TFunction } from 'i18next';

/**
 * What was wrong with a PIN, said so that the next step is clear. Null when the
 * failure was about something else, and has words of its own.
 */
export function pinProblem(error: unknown, t: TFunction): string | null {
  if (!(error instanceof AppError)) return null;
  if (error.code === 'REQUEST_005') return t('lock.request.pinBurned');
  if (error.code !== 'REQUEST_004') return null;

  const left = error.problem?.attemptsLeft;
  return typeof left === 'number' && left > 0
    ? t('lock.request.pinWrong', { count: left })
    : t('lock.request.pinBurned');
}
