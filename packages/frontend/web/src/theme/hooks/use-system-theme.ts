import { useSyncExternalStore } from 'react';
import type { Theme } from '../lib/theme-choice';

const QUERY = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/** What the device asks for right now. Many change it by themselves at sunset. */
export function useSystemTheme(): Theme {
  return useSyncExternalStore(subscribe, () =>
    window.matchMedia(QUERY).matches ? 'dark' : 'light',
  );
}
