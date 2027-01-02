import { AppError } from '@dopaminita/frontend-core';
import type { TFunction } from 'i18next';
import { expect, it } from 'vitest';
import { pinProblem } from './pin-problem';

const t = ((key: string, values?: { count?: number }) =>
  values?.count === undefined ? key : `${key}:${values.count}`) as unknown as TFunction;

const failure = (code: string, problem: Record<string, unknown> = {}) => {
  const error = new AppError({ code, message: code });
  Object.assign(error, { problem });
  return error;
};

it.each([
  [failure('REQUEST_004', { attemptsLeft: 4 }), 'lock.request.pinWrong:4'],
  [failure('REQUEST_004', { attemptsLeft: 1 }), 'lock.request.pinWrong:1'],
  [failure('REQUEST_004', { attemptsLeft: 0 }), 'lock.request.pinBurned'],
  [failure('REQUEST_004'), 'lock.request.pinBurned'],
  [failure('REQUEST_005'), 'lock.request.pinBurned'],
])('says what to do about %s', (error, said) => {
  expect(pinProblem(error, t)).toBe(said);
});

it.each([failure('NETWORK_ERROR'), new Error('offline'), null, undefined])(
  'leaves %s to whoever knows about it',
  (error) => {
    expect(pinProblem(error, t)).toBeNull();
  },
);
