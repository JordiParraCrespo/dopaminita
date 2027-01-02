import type { GuardianCharacter } from '@dopaminita/shared/constants/lock';
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { usePageManifest } from '@/features/guardianship/hooks/use-page-manifest';

const ADDRESS = '/api/v1/guardian/mum/manifest.webmanifest?from=today';
const TOMORROW = '/api/v1/guardian/mum/manifest.webmanifest?from=tomorrow';

const manifests = () =>
  [...document.querySelectorAll('link[rel="manifest"]')].map((link) => link.getAttribute('href'));
const icon = () => document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href');

const open = (address?: string, character?: GuardianCharacter) =>
  renderHook(({ address, character }) => usePageManifest(address, character), {
    initialProps: { address, character },
  });

beforeEach(() => {
  document.head.innerHTML = '<link rel="apple-touch-icon" href="/ours.png">';
});
afterEach(() => {
  document.head.innerHTML = '';
});

it('names the manifest as it was given, and the plush as the icon', () => {
  open(ADDRESS, 'bruna');
  expect(manifests()).toEqual([ADDRESS]);
  expect(icon()).toBe('/characters/bruna-icon-192.png');
});

it('names none until the page is there', () => {
  const { rerender } = open();
  expect(manifests()).toEqual([]);
  expect(icon()).toBe('/ours.png');

  rerender({ address: ADDRESS, character: 'bruna' });
  expect(manifests()).toEqual([ADDRESS]);
});

it('has one at a time when the address changes, and the same one while it does not', () => {
  const { rerender } = open(ADDRESS, 'bruna');
  const first = document.querySelector('link[rel="manifest"]');
  rerender({ address: ADDRESS, character: 'bruna' });
  expect(document.querySelector('link[rel="manifest"]')).toBe(first);

  rerender({ address: TOMORROW, character: 'bruna' });
  expect(manifests()).toEqual([TOMORROW]);
});

it('leaves the head as it found it', () => {
  open(ADDRESS, 'bruna').unmount();
  expect(manifests()).toEqual([]);
  expect(new URL(icon() ?? '', 'http://localhost').pathname).toBe('/ours.png');
});
