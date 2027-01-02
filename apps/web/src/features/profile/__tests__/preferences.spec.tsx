import type { DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { ThemeProvider } from '@dopaminita/frontend-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PreferencesSection } from '@/features/profile/sections/preferences';

const changeLanguage = vi.fn();
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage },
  }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

beforeEach(() => {
  localStorage.clear();
  changeLanguage.mockClear();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const STORED = { theme: 'system', locale: 'en' };

function openPane(update = vi.fn(async (dto: object) => dto)) {
  const userSettings = { get: vi.fn(async () => STORED), update };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DopaminitaProvider app={{ userSettings } as unknown as DopaminitaApp}>
        <ThemeProvider>
          <PreferencesSection />
        </ThemeProvider>
      </DopaminitaProvider>
    </QueryClientProvider>,
  );
  return userSettings;
}
const option = (key: string) => screen.getByRole('button', { name: key });
const isTaken = (key: string) => option(key).getAttribute('aria-pressed') === 'true';

describe('PreferencesSection', () => {
  it('shows the theme that was chosen here, and saves only what was changed', async () => {
    const { update } = openPane();
    expect(isTaken('settings.preferences.themes.system')).toBe(true);

    fireEvent.click(option('settings.preferences.themes.dark'));
    expect(isTaken('settings.preferences.themes.dark')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await waitFor(() => expect(update).toHaveBeenCalledWith({ ...STORED, theme: 'dark' }));
  });

  it('goes back to what the device says', async () => {
    const { update } = openPane();
    fireEvent.click(option('settings.preferences.themes.dark'));
    fireEvent.click(option('settings.preferences.themes.system'));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await waitFor(() => expect(update).toHaveBeenLastCalledWith({ ...STORED, theme: 'system' }));
  });

  it('keeps one choice taken when it is pressed again', () => {
    const { update } = openPane();
    fireEvent.click(option('settings.preferences.themes.system'));
    expect(isTaken('settings.preferences.themes.system')).toBe(true);
    expect(update).not.toHaveBeenCalled();
  });

  it('changes the language here at once, and says so when it was not saved', async () => {
    openPane(vi.fn(async () => Promise.reject(new Error('offline'))));
    fireEvent.click(option('language.es'));
    expect(changeLanguage).toHaveBeenCalledWith('es');
    expect((await screen.findByRole('alert')).textContent).not.toBe('');
  });
});
