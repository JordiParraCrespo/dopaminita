import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { i18nReady } from '../../i18n';
import type { AnswerView, HolderView } from '../lib/lock-views';
import { HolderList } from './holder-list';

beforeAll(() => i18nReady);
afterEach(cleanup);

const now = new Date('2027-01-02T10:00:00Z');
const holder = (name: string, reach: HolderView['reach'] = 'push'): HolderView => ({
  id: name,
  name,
  character: 'bruna',
  reach,
});
const answer = (name: string, more: Partial<AnswerView>): AnswerView => ({
  guardianId: name,
  answer: 'yes',
  message: '',
  pinUntil: null,
  ...more,
});
const show = (holders: HolderView[], answers: AnswerView[] = []) =>
  render(
    <HolderList
      holders={holders}
      answers={answers}
      now={now}
      messageFor={({ name }) => `Hi ${name}`}
    />,
  );
const row = (name: string) => within(screen.getByText(name).closest('li') as HTMLElement);

it('says what became of each one, side by side', () => {
  show(
    [holder('Mum'), holder('Nil'), holder('Zoe'), holder('Ada', null), holder('Leo')],
    [
      answer('Mum', { pinUntil: new Date(now.getTime() + 60_000) }),
      answer('Nil', { answer: 'no', message: 'walk' }),
      answer('Zoe', { answer: 'no', message: 'Finish your homework' }),
    ],
  );

  expect(row('Mum').getByText('Has a PIN for you')).toBeTruthy();
  expect(row('Nil').getByText('Go for a walk and tell me about it.')).toBeTruthy();
  expect(row('Zoe').getByText('Finish your homework')).toBeTruthy();
  expect(row('Ada').getByText('Gets no notifications')).toBeTruthy();
  expect(row('Leo').getByText('Asked')).toBeTruthy();
});

it('writes to whoever may still help, and leaves alone who said no', () => {
  show([holder('Mum'), holder('Nil')], [answer('Nil', { answer: 'no' })]);

  const link = row('Mum').getByRole('link', { name: 'Send on WhatsApp: Mum' });
  expect(link.getAttribute('href')).toBe('https://wa.me/?text=Hi%20Mum');
  expect(row('Nil').queryByRole('link')).toBeNull();
});

it('stops promising a PIN the moment it runs out', () => {
  show([holder('Mum')], [answer('Mum', { pinUntil: now })]);
  expect(screen.queryByText('Has a PIN for you')).toBeNull();
  expect(row('Mum').getByText('Asked')).toBeTruthy();
});

it('is empty without anyone to ask', () => {
  const { container } = show([]);
  expect(container.querySelectorAll('li')).toHaveLength(0);
});
