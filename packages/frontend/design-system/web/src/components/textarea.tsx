import type * as React from 'react';

import { cn } from '../lib/utils';

/** Grows with what is written in it. */
function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'field-sizing-content min-h-20 w-full resize-none rounded-xl border border-transparent bg-surface-sunken px-4 py-3 text-base leading-normal text-ink-900 transition-[background-color,border-color] placeholder:text-ink-400 hover:bg-surface-hover focus-visible:border-focus-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
