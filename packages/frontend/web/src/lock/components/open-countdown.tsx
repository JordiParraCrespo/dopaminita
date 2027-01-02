import type { ReactNode } from 'react';
import { countdown } from '../lib/lock-words';

/** Something is open: what, and how long is left of it. */
export function OpenCountdown({
  media,
  title,
  label,
  until,
  now,
  children,
}: {
  media?: ReactNode;
  title: string;
  /** What happens when it reaches zero. */
  label: string;
  until: Date;
  now: Date;
  /** The button that ends it early. */
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-[1_1_13rem] items-center gap-3">
        {media}
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-md font-semibold text-pretty text-ink-900">{title}</span>
          <span className="text-sm text-ink-600">{label}</span>
        </div>
      </div>
      <span role="timer" className="text-4xl font-semibold text-ink-900 tabular-nums">
        {countdown(Number(until) - Number(now))}
      </span>
      {children}
    </div>
  );
}
