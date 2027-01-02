import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { i18nReady } from '../../i18n';
import { PinEntry } from './pin-entry';

beforeAll(() => i18nReady);
afterEach(cleanup);

const until = new Date(2027, 0, 2, 18, 42);
const show = (props: Partial<Parameters<typeof PinEntry>[0]> = {}) => (
  <PinEntry
    names={['Mum']}
    until={until}
    problem={null}
    isPending={false}
    onTry={async () => {}}
    {...props}
  />
);
const field = () => screen.getByLabelText<HTMLInputElement>(/for the PIN/);
const type = (value: string) => fireEvent.change(field(), { target: { value } });

it('is ready to be typed in, and says who to ask and until when it works', () => {
  render(show({ names: ['Mum', 'Nil'] }));

  expect(document.activeElement).toBe(field());
  expect(field().labels?.[0].textContent).toBe('Ask Mum or Nil for the PIN');
  expect(screen.getByText(/They work until 6:42/)).toBeTruthy();
});

it('tries a PIN once, when its last number goes in', () => {
  const onTry = vi.fn(async () => {});
  render(show({ onTry }));

  type('4');
  type('48');
  type('481');
  expect(onTry).not.toHaveBeenCalled();
  type('4815');
  expect(onTry).toHaveBeenCalledExactlyOnceWith('4815');
});

it('takes a PIN pasted with whatever came around it', () => {
  const onTry = vi.fn(async () => {});
  render(show({ onTry }));

  type('PIN: 48-15 ');
  expect(onTry).toHaveBeenCalledExactlyOnceWith('4815');
});

it('empties itself after a wrong one and keeps the cursor for the next', async () => {
  let refuse: () => void = () => {};
  const onTry = vi.fn(() => new Promise((_, reject) => (refuse = () => reject(new Error('no')))));
  const { rerender } = render(show({ onTry }));
  type('1111');
  rerender(show({ onTry, isPending: true }));

  expect(field().readOnly).toBe(true);
  expect(document.activeElement).toBe(field());

  await act(async () => refuse());
  rerender(show({ onTry, problem: 'That is not it. 4 tries left.' }));

  await waitFor(() => expect(field().value).toBe(''));
  expect(document.activeElement).toBe(field());
  expect(screen.getByRole('alert').textContent).toBe('That is not it. 4 tries left.');
  expect(field().getAttribute('aria-invalid')).toBe('true');

  // The same four numbers again are another try, not one already made.
  type('1111');
  expect(onTry).toHaveBeenCalledTimes(2);
});
