'use client';

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import type * as React from 'react';
import { Toaster as Sonner, type ToasterProps, toast } from 'sonner';

const PILL = {
  '--normal-bg': 'var(--surface-inverse)',
  '--normal-text': 'var(--on-inverse)',
  '--normal-border': 'transparent',
  '--border-radius': '24px',
} as React.CSSProperties;

/** Drawn in the inverse colours, so it needs no theme: it reads on both. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="top-center"
      icons={{
        success: <CircleCheckIcon className="size-4.5" />,
        info: <InfoIcon className="size-4.5" />,
        warning: <TriangleAlertIcon className="size-4.5" />,
        error: <OctagonXIcon className="size-4.5" />,
        loading: <Loader2Icon className="size-4.5 animate-spin" />,
      }}
      style={PILL}
      {...props}
    />
  );
}

/** Re-exported so that apps need no `sonner` of their own. */
export { Toaster, toast };
