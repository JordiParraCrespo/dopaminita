import type { OwnGuardian } from '@dopaminita/frontend-consumer';
import type { DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { usePageManifest } from '@/features/guardianship/hooks/use-page-manifest';

const MUM: OwnGuardian = {
  id: 'mum',
  name: 'Mum',
  character: 'bruna',
  locale: 'en',
  email: null,
  hasPush: false,
};
const MANIFEST = {
  id: '/g/mum',
  name: 'Ada’s key',
  start_url: '/g/mum?from=the.code',
  scope: '/g/',
  icons: [{ src: '/characters/bruna-icon-192.png', sizes: '192x192' }],
};

const links = (rel: string) =>
  [...document.querySelectorAll(`link[rel="${rel}"]`)].map((link) => link.getAttribute('href'));
const icon = () => new URL(links('apple-touch-icon')[0] ?? '', window.location.origin).pathname;

let kept: Blob[];

beforeEach(() => {
  document.head.innerHTML = '<link rel="apple-touch-icon" href="/ours.png">';
  kept = [];
  URL.createObjectURL = (blob) => `blob:${kept.push(blob as Blob)}`;
});
afterEach(() => {
  document.head.innerHTML = '';
});

function open(guardian: OwnGuardian | undefined, manifest = vi.fn(async () => MANIFEST)) {
  const app = { container: { get: () => ({ manifest }) } } as unknown as DopaminitaApp;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <DopaminitaProvider app={app}>{children}</DopaminitaProvider>
    </QueryClientProvider>
  );
  return renderHook(({ guardian }) => usePageManifest(guardian), {
    wrapper,
    initialProps: { guardian },
  });
}

it('hands the browser a manifest that needs no cookie, with every address in full', async () => {
  open(MUM);
  await waitFor(() => expect(links('manifest')).toEqual(['blob:1']));
  expect(kept[0]?.type).toBe('application/manifest+json');
  const { origin } = window.location;
  expect(JSON.parse((await kept[0]?.text()) ?? '')).toEqual({
    id: `${origin}/g/mum`,
    name: 'Ada’s key',
    start_url: `${origin}/g/mum?from=the.code`,
    scope: `${origin}/g/`,
    icons: [{ src: `${origin}/characters/bruna-icon-192.png`, sizes: '192x192' }],
  });
});

it('names none until the page is there, or when it does not come', async () => {
  const { rerender } = open(undefined);
  expect([links('manifest'), icon()]).toEqual([[], '/ours.png']);
  rerender({ guardian: MUM });
  await waitFor(() => expect(links('manifest')).toEqual(['blob:1']));

  document.head.innerHTML = '';
  const refused = vi.fn().mockRejectedValue(new Error('no network'));
  open(MUM, refused);
  await waitFor(() => expect(refused).toHaveBeenCalled());
  expect(links('manifest')).toEqual([]);
});

it('has one at a time, with the plush of whoever it is', async () => {
  const { rerender } = open(MUM);
  await waitFor(() => expect(links('manifest')).toEqual(['blob:1']));
  expect(icon()).toBe('/characters/bruna-icon-192.png');

  rerender({ guardian: { ...MUM, character: 'nil' } });
  await waitFor(() => expect(links('manifest')).toEqual(['blob:2']));
  expect(icon()).toBe('/characters/nil-icon-192.png');
});

it('leaves the head as it found it', async () => {
  const { unmount } = open(MUM);
  await waitFor(() => expect(links('manifest')).toEqual(['blob:1']));
  unmount();
  expect([links('manifest'), icon()]).toEqual([[], '/ours.png']);
});
