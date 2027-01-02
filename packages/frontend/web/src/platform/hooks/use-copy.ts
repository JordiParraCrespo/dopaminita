import { toast } from '@dopaminita/design-system-web';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** How long a button stays flipped to its "done" state. */
const CONFIRM_MS = 1200;

/**
 * How pages copied before there was `navigator.clipboard`, which is missing over
 * plain HTTP, and which some apps refuse to the pages they show inside.
 */
function copySelection(value: string): boolean {
  const before = document.activeElement;
  const field = document.createElement('textarea');
  field.value = value;
  field.readOnly = true;
  // Safari selects nothing that is not on the page, and nobody has to see it.
  Object.assign(field.style, { position: 'fixed', top: '0', opacity: '0' });
  document.body.append(field);
  field.focus();
  field.setSelectionRange(0, value.length);
  const isCopied = document.execCommand?.('copy') ?? false;
  field.remove();
  if (before instanceof HTMLElement) before.focus();
  return isCopied;
}

/**
 * Copy a value, and say so.
 *
 * A clipboard write is silent, so without confirmation there is no way to tell
 * a successful copy from a dead button. Three screens had each grown their own
 * version of this — same `useState`, same 1200ms `setTimeout`, same icon flip —
 * and a fourth (the audit log's "copy id") had no feedback at all.
 *
 * `copied` drives the icon flip for controls where the button *is* the
 * affordance; the toast covers the ones where it is a menu item that has
 * already closed. A second copy restarts the window rather than letting the
 * first timer flip the button back early. The timer is not cleared on unmount:
 * a state update on an unmounted component is a no-op in React, so there is
 * nothing to clean up and no effect to do it in.
 */
export function useCopy(): {
  copied: boolean;
  copy: (value: string) => Promise<void>;
} {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const copy = useCallback(
    async (value: string) => {
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        // Where neither way works this stays quiet, rather than raising an error
        // the reader cannot act on.
        if (!copySelection(value)) return;
      }

      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), CONFIRM_MS);
      toast.success(t('toasts.copied'));
    },
    [t],
  );

  return { copied, copy };
}
