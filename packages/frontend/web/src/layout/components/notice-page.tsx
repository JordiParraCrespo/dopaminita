import type { ReactNode } from 'react';
import { Mascot, type Mood } from '../../mascot';

/** A whole page that says one thing: a link that ran out, a goodbye. */
export function NoticePage({
  mood,
  title,
  description,
  children,
}: {
  mood: Mood;
  title: string;
  description?: ReactNode;
  /** What can be done about it. */
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <Mascot mood={mood} className="mb-5 size-48" />
      <h1 className="text-2xl font-semibold text-balance text-ink-900">{title}</h1>
      {description ? (
        <p className="mt-2.5 text-base leading-normal text-balance text-ink-600">{description}</p>
      ) : null}
      {children ? (
        <div className="mt-7 flex w-full flex-col items-center gap-3">{children}</div>
      ) : null}
    </main>
  );
}
