import type { GuardianCharacter } from '@dopaminita/shared/constants/lock';
import { useEffect } from 'react';

/**
 * Makes this page one that can be put on a Home Screen. Each guardian has a
 * manifest and an icon of their own, so neither can be a line of `index.html`.
 */
export function usePageManifest(guardianId: string, character: GuardianCharacter | undefined) {
  // The document's head, which React does not draw: a manifest is read from there, with this page's cookie.
  useEffect(() => {
    if (!character) return;
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.crossOrigin = 'use-credentials';
    manifest.href = `/api/v1/guardian/${guardianId}/manifest.webmanifest`;
    document.head.append(manifest);

    // An iPhone takes the icon from here and not from the manifest. It is
    // changed, not added: with two of them it may take the other one.
    const icon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    const before = icon?.href;
    if (icon) icon.href = `/characters/${character}-icon-192.png`;

    return () => {
      manifest.remove();
      if (icon && before) icon.href = before;
    };
  }, [guardianId, character]);
}
