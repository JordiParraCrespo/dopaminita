import type * as React from 'react';

import { cn } from '../lib/utils';

/**
 * Dopaminita in one shape: the round body and its two antennae, with a keyhole
 * where the belly is. One ink, so it follows the text around it.
 */
function BrandMark({ className, size = 24, ...props }: React.ComponentProps<'svg'> & { size?: number }) {
  return (
    <svg
      data-slot="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
      {...props}
    >
      <g stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
        <path d="M18.2 16.5C17.6 13 16.4 10 14 7.6" />
        <path d="M29.8 16.5C30.4 13 31.6 10 34 7.6" />
      </g>
      <circle cx="13" cy="6.6" r="3.6" fill="currentColor" />
      <circle cx="35" cy="6.6" r="3.6" fill="currentColor" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M24 13.5c9.7 0 15.5 7 15.5 16.2 0 8.6-6.1 13.8-15.5 13.8S8.5 38.3 8.5 29.7C8.5 20.5 14.3 13.5 24 13.5Zm0 9.3a4.6 4.6 0 0 0-2.5 8.46l-1.2 5.24c-.2.8.4 1.5 1.2 1.5h5c.8 0 1.4-.7 1.2-1.5l-1.2-5.24A4.6 4.6 0 0 0 24 22.8Z"
      />
    </svg>
  );
}

export { BrandMark };
