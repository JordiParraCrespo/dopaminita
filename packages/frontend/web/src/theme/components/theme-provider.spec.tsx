import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './theme-provider';

let isDark = false;
let listeners = new Set<() => void>();
let theme: ReturnType<typeof useTheme>;

function Reader() {
  theme = useTheme();
  return null;
}
const show = () =>
  render(
    <ThemeProvider>
      <Reader />
    </ThemeProvider>,
  );
const sunset = () =>
  act(() => {
    isDark = true;
    for (const tell of listeners) tell();
  });

beforeEach(() => {
  isDark = false;
  listeners = new Set();
  localStorage.clear();
  window.matchMedia = vi.fn(() => ({
    matches: isDark,
    addEventListener: (_: string, tell: () => void) => listeners.add(tell),
    removeEventListener: (_: string, tell: () => void) => listeners.delete(tell),
  })) as never;
});
afterEach(cleanup);

it('goes dark with the device while nothing else was picked', () => {
  show();
  expect(theme).toMatchObject({ choice: 'system', theme: 'light' });

  sunset();
  expect(theme).toMatchObject({ choice: 'system', theme: 'dark' });
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  expect(document.documentElement.classList.contains('light')).toBe(false);
});

it('keeps what was picked here, over the device and after a reload', () => {
  show();
  act(() => theme.setTheme('light'));
  sunset();
  expect(theme).toMatchObject({ choice: 'light', theme: 'light' });

  cleanup();
  show();
  expect(theme).toMatchObject({ choice: 'light', theme: 'light' });

  act(() => theme.setTheme('system'));
  expect(theme).toMatchObject({ choice: 'system', theme: 'dark' });
  expect(localStorage.getItem('theme')).toBeNull();
});

it('does not trust what it finds stored', () => {
  localStorage.setItem('theme', 'purple');
  show();
  expect(theme.choice).toBe('system');
});

it('stops listening once it is gone', () => {
  const { unmount } = show();
  expect(listeners.size).toBe(1);
  unmount();
  expect(listeners.size).toBe(0);
});
