// @vitest-environment jsdom
import type { DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '../../theme';
import i18n, { i18nReady, LOCALE_STORAGE_KEY } from '../lib/i18n';
import { useApplyUserSettings } from './use-apply-user-settings';

beforeEach(async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  await i18nReady;
  await i18n.changeLanguage('en');
  localStorage.clear();
});

async function visit(saved: { theme: string; locale: string }) {
  const get = vi.fn(async () => saved);
  const app = { userSettings: { get } } as unknown as DopaminitaApp;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>
      <DopaminitaProvider app={app}>
        <ThemeProvider>{children}</ThemeProvider>
      </DopaminitaProvider>
    </QueryClientProvider>
  );
  const { result } = renderHook(
    () => {
      useApplyUserSettings();
      return useTheme().choice;
    },
    { wrapper },
  );
  await waitFor(() => expect(get).toHaveBeenCalled());
  await act(async () => {});
  return result;
}

it('opens a new browser in the language and the theme of the account', async () => {
  const theme = await visit({ theme: 'dark', locale: 'es' });
  await waitFor(() => expect(i18n.resolvedLanguage).toBe('es'));
  expect(theme.current).toBe('dark');
});

it('leaves a browser that chose for itself as it is', async () => {
  localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
  await visit({ theme: 'system', locale: 'es' });
  expect(i18n.resolvedLanguage).toBe('en');
});

it('starts there, and does not follow every change made elsewhere', async () => {
  await visit({ theme: 'system', locale: 'es' });
  await waitFor(() => expect(i18n.resolvedLanguage).toBe('es'));
  await visit({ theme: 'system', locale: 'en' });
  expect(i18n.resolvedLanguage).toBe('es');
});
