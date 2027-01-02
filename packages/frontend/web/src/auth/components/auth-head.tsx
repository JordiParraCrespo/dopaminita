import type { ReactNode } from 'react';
import { Mascot, type Mood } from '../../mascot';

/** What a sign-in screen opens with: Dopaminita, a title, and a line under it. */
export function AuthHead({
  mood,
  title,
  children,
}: {
  mood: Mood;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col items-center text-center">
      <Mascot mood={mood} className="mb-3 size-40" />
      <h1 className="text-2xl font-semibold text-balance text-ink-900">{title}</h1>
      {children ? (
        <p className="mt-2 text-base leading-normal text-balance text-ink-600">{children}</p>
      ) : null}
    </header>
  );
}
