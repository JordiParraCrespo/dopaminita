import type { HomeScreenManifest, OwnGuardian } from '@dopaminita/frontend-consumer';
import { useHomeScreenManifest } from '@dopaminita/frontend-consumer/react';
import { useEffect } from 'react';

const inFull = (path: string) => new URL(path, window.location.origin).href;

/** Every address is written in full, because a blob has none that they could start from. */
function keepInMemory(manifest: HomeScreenManifest): string {
  const text = JSON.stringify({
    ...manifest,
    id: inFull(manifest.id),
    start_url: inFull(manifest.start_url),
    scope: inFull(manifest.scope),
    icons: manifest.icons.map((icon) => ({ ...icon, src: inFull(icon.src) })),
  });
  return URL.createObjectURL(new Blob([text], { type: 'application/manifest+json' }));
}

/**
 * Makes this page one that can be put on a Home Screen. Each guardian has a
 * manifest and an icon of their own, so neither can be a line of `index.html`.
 * The page reads the manifest itself: the newest Safaris ask for one without
 * the page's cookie, and without the cookie nobody is given it.
 */
export function usePageManifest(guardian: OwnGuardian | undefined) {
  const { data: address } = useHomeScreenManifest(guardian, keepInMemory);
  const character = guardian?.character;

  // The document's head, which React does not draw: a browser looks for the manifest there.
  useEffect(() => {
    if (!address) return;
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = address;
    document.head.append(manifest);
    return () => manifest.remove();
  }, [address]);

  // The same head. An iPhone takes the icon from here and not from the manifest.
  // It is changed, not added: with two of them it may take the other one.
  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (!icon || !character) return;
    const before = icon.href;
    icon.href = `/characters/${character}-icon-192.png`;
    return () => {
      icon.href = before;
    };
  }, [character]);
}
