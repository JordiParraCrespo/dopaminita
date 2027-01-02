import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { DopaminitaApp } from '../../di/dopaminita-app';
import { DopaminitaProvider } from '../context';
import { userSettingsKeys, useUpdateUserSettings, useUserSettings } from '../user-settings.queries';

const SAVED = {
  userId: 'user-1',
  theme: 'dark',
  locale: 'en',
  createdAt: new Date('2026-09-01T10:00:00Z'),
  updatedAt: new Date('2026-09-01T10:00:00Z'),
};

function setup() {
  const userSettings = {
    get: vi.fn().mockResolvedValue(SAVED),
    update: vi.fn().mockResolvedValue(SAVED),
  };
  const app = { userSettings } as unknown as DopaminitaApp;
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <DopaminitaProvider app={app}>{children}</DopaminitaProvider>
    </QueryClientProvider>
  );
  return { wrapper, userSettings, queryClient };
}

describe('user settings', () => {
  it('reads the preferences through the kernel service', async () => {
    const { wrapper, userSettings } = setup();

    const { result } = renderHook(() => useUserSettings(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(userSettings.get).toHaveBeenCalled();
  });

  it('lays the change over what is stored now, not over the copy on screen', async () => {
    // The language was changed on another device after this one read the
    // document. The endpoint replaces all of it, so sending the copy on screen
    // with a new theme would change the language back.
    const { wrapper, userSettings, queryClient } = setup();
    queryClient.setQueryData(userSettingsKeys.me(), SAVED);
    userSettings.get.mockResolvedValue({ ...SAVED, locale: 'es' });
    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper });

    act(() => result.current.mutate({ theme: 'light' }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(userSettings.update).toHaveBeenCalledWith({ theme: 'light', locale: 'es' });
  });

  it('keeps both of two changes made in a row', async () => {
    const { wrapper, userSettings } = setup();
    let stored = { ...SAVED, theme: 'system' };
    userSettings.get.mockImplementation(async () => stored);
    userSettings.update.mockImplementation(async (next) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      stored = { ...stored, ...next };
      return stored;
    });
    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper });

    act(() => {
      result.current.mutate({ theme: 'dark' });
      result.current.mutate({ locale: 'es' });
    });

    await waitFor(() => expect(userSettings.update).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(stored).toMatchObject({ theme: 'dark', locale: 'es' }));
  });

  it('is not undone by a read that left before the save', async () => {
    const { wrapper, userSettings, queryClient } = setup();
    let answer: (stale: unknown) => void = () => {};
    userSettings.get.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    renderHook(() => useUserSettings(), { wrapper });
    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper });

    act(() => result.current.mutate({ theme: 'dark' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await act(async () => answer({ ...SAVED, theme: 'light' }));

    expect(queryClient.getQueryData(userSettingsKeys.me())).toEqual(SAVED);
  });

  it('shows the saved document', async () => {
    const { wrapper, userSettings, queryClient } = setup();
    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper });

    const dto = { theme: 'dark', locale: 'en' } as const;
    act(() => result.current.mutate(dto));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(userSettings.update).toHaveBeenCalledWith(dto);
    expect(queryClient.getQueryData(userSettingsKeys.me())).toBe(SAVED);
  });
});
