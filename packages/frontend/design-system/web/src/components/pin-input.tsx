'use client';

import type * as React from 'react';

import { cn } from '../lib/utils';

/**
 * A few digits, one box each.
 *
 * It is one real field under boxes that are only drawn: pasting, deleting, a
 * phone's suggested code and a screen reader all work as in any other field.
 * While a PIN is being tried make it `readOnly`, not `disabled`: a disabled
 * field lets go of the cursor, and the next try has nowhere to be typed.
 */
function PinInput({
  length = 4,
  value,
  onValueChange,
  onComplete,
  misses = 0,
  className,
  readOnly,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'maxLength'> & {
  length?: number;
  value: string;
  onValueChange: (value: string) => void;
  /** The last digit went in. */
  onComplete?: (value: string) => void;
  /** How many times it was wrong: every new one shakes the boxes again. */
  misses?: number;
}) {
  return (
    <div data-slot="pin-input" className={cn('group/pin relative w-fit', className)}>
      <input
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        value={value}
        readOnly={readOnly}
        aria-invalid={misses > 0 || undefined}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '').slice(0, length);
          onValueChange(digits);
          if (digits.length === length && digits !== value) onComplete?.(digits);
        }}
        className="absolute inset-0 z-10 size-full cursor-text rounded-2xl bg-transparent text-md text-transparent caret-transparent outline-none read-only:cursor-default"
        {...props}
      />
      <div
        key={misses}
        aria-hidden="true"
        className={cn('flex gap-2.5', misses > 0 && 'animate-no', readOnly && 'opacity-50')}
      >
        {Array.from({ length }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a box is its position
            key={index}
            data-active={index === Math.min(value.length, length - 1)}
            className="flex h-16 w-13 items-center justify-center rounded-2xl bg-secondary text-3xl font-semibold text-ink-900 tabular-nums transition-shadow group-focus-within/pin:data-[active=true]:ring-2 group-focus-within/pin:data-[active=true]:ring-focus-ring"
          >
            {value[index]}
          </span>
        ))}
      </div>
    </div>
  );
}

export { PinInput };
